"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useDash } from "@/components/Dash";
import { memberOf, useFace, useMembers, type Member } from "@/components/Face";
import { COLORS, nameOf } from "@/lib/chat";
import { BYE, CALL, called, callOf, HELLO, nextCall, readCalls, TALK, type CallSave, type Talk } from "@/lib/fancall";
import { play } from "@/lib/sound";
import { useSave, type Saved } from "@/lib/useSave";

export function FanCall({ first, names }: { first: Saved<CallSave>; names: Record<string, string> }) {
  const { value, change, problem } = useSave(CALL, readCalls, first);
  const { day } = useDash();
  const members = useMembers();
  const [live, setLive] = useState<{ id: number; n: number } | null>(null);
  const [signed, setSigned] = useState(false);
  const name = (n: number) => nameOf({ names }, n);
  const today = value.calls.filter((c) => c.day === day).length;

  if (live) {
    const talks = callOf(live.id);
    const talk = talks[live.n];
    const after = talks[live.n + 1];
    return (
      <Call
        key={live.n}
        talk={talk}
        member={memberOf(members, talk.by)}
        name={name(talk.by)}
        place={`Call ${live.n + 1} of ${talks.length}`}
        after={after ? `${name(after.by)} is next` : "That was the last call"}
        quit={() => setLive(null)}
        end={() => {
          if (after) return setLive({ ...live, n: live.n + 1 });
          setLive(null);
          setSigned(true);
          play("party");
          void change(called(live.id, day));
        }}
      />
    );
  }
  return (
    <>
      {problem && (
        <p className="problem" role="alert">
          That didn’t save. Check your internet and try again.
        </p>
      )}
      <section className="panel fan" aria-labelledby="fanH">
        <h2 id="fanH">{signed ? "They signed it for you" : "Six calls are waiting"}</h2>
        {signed ? (
          <ul className="autographs">
            {members.map((m) => (
              <Signature key={m.who} member={m} name={name(m.n)} />
            ))}
          </ul>
        ) : (
          <p>Everyone gets 30 seconds with you and asks one quick question, like in Part 1. When the time is up, the next one is already calling.</p>
        )}
        <p>{signed ? "Six answers in under four minutes. They have new questions for every call." : "Answer out loud with two or three sentences: the answer, a reason, and one small detail."}</p>
        <div className="row">
          <button
            className="btn"
            onClick={() => {
              setSigned(false);
              setLive({ id: nextCall(value), n: 0 });
            }}
          >
            {today ? "Call again" : "Pick up"}
          </button>
        </div>
        <p className="sub">
          No camera and no recording, they can’t really see you. For the whole test use <a href="/fun/speaking-roulette.html">Speaking practice</a>.
        </p>
      </section>
    </>
  );
}

function Signature({ member, name }: { member: Member; name: string }) {
  return (
    <li style={{ "--her": COLORS[member.n % COLORS.length], "--turn": `${[-5, 4, -3, 5, -4, 3][member.n % 6]}deg` } as CSSProperties}>
      {useFace(member.who)}
      <b>{name}</b>
    </li>
  );
}

function Call({ talk, member, name, place, after, quit, end }: { talk: Talk; member: Member | undefined; name: string; place: string; after: string; quit: () => void; end: () => void }) {
  const face = useFace(member?.who);
  const [secs, setSecs] = useState(0); // since she picked up
  const from = useRef(0);
  const done = useRef(end);
  done.current = end;
  const over = secs >= HELLO + TALK;
  useEffect(() => {
    from.current = performance.now();
    const t = setInterval(() => {
      const s = (performance.now() - from.current) / 1000;
      setSecs(s);
      if (s < HELLO + TALK + BYE) return;
      clearInterval(t);
      done.current();
    }, 100);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (over) play("flip");
  }, [over]);
  const left = Math.ceil(Math.min(TALK, HELLO + TALK - secs));
  const say = secs < HELLO ? "Get ready..." : over ? after : left <= 5 ? "Finish your sentence!" : left <= 12 ? "One small detail?" : left <= 21 ? "And why?" : "Go! Answer first.";
  return (
    <section className="panel call" aria-labelledby="fanH" data-over={over || undefined} style={{ "--her": COLORS[(member?.n ?? 0) % COLORS.length] } as CSSProperties}>
      <div className="panel-head">
        <h2 id="fanH">{name}</h2>
        <button className="link" onClick={quit}>
          Leave
        </button>
      </div>
      <div className="call-screen">
        <p className="clock" data-soon={(!over && left <= 5) || undefined} role="timer">
          {over ? "0:00" : `0:${String(left).padStart(2, "0")}`}
        </p>
        <p className="says" key={over ? "bye" : "hi"}>
          {over ? talk.bye : talk.hi}
        </p>
        <div className="caller">{face}</div>
        {over && <p className="up">Time’s up!</p>}
      </div>
      <p className="question">{talk.question}</p>
      <div className="left-bar">
        <i style={{ width: `${Math.max(0, Math.min(1, (HELLO + TALK - secs) / TALK)) * 100}%` }} />
      </div>
      <p className="nudge" aria-live="polite">
        {say}
      </p>
      <div className="row">
        <button className="btn plain" disabled={over || secs < HELLO} onClick={() => (from.current = performance.now() - (HELLO + TALK) * 1000)}>
          Say bye early
        </button>
      </div>
      <p className="sub">{place}</p>
    </section>
  );
}
