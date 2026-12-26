"use client";

import Link from "next/link";
import { Fragment, useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { useDash } from "@/components/Dash";
import { memberOf, useFace, type Member } from "@/components/Face";
import { Sprite } from "@/components/Sprite";
import { useChat } from "@/components/useChat";
import { COLORS, FACES, heard, jobName, LONGEST_NAME, LONGEST_STATUS, missionText, react, rename, reply, setStatus, STATUSES, YOU, type ChatSave, type Facts, type Talk } from "@/lib/chat";
import type { Saved } from "@/lib/useSave";

type Chat = ReturnType<typeof useChat>;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const dayName = (day: string, today: string) =>
  day === today ? "Today" : new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric" });

export function ChatRoom({ facts: start, first }: { facts: Facts; first: Saved<ChatSave> }) {
  const chat = useChat(start, first);
  const { value, change, problem, facts, waiting, members } = chat;
  // How many lines of a talk you can see. All of them when it isn't in here.
  const [shown, setShown] = useState<Record<string, number>>({});
  const box = useRef<HTMLDivElement>(null);

  // New talks are saved right away, and then everyone types.
  useEffect(() => {
    if (!waiting.length || problem) return;
    if (!calm()) setShown((s) => ({ ...Object.fromEntries(waiting.map((t) => [t.id, 0])), ...s }));
    void change((s) => waiting.reduce((x, t) => heard(t)(x), s));
  }, [waiting, change, problem]);

  const talking = value.log.find((t) => (shown[t.id] ?? Infinity) < t.lines.length);
  const next = talking?.lines[shown[talking.id]];
  const id = talking?.id;
  const text = next?.text;
  useEffect(() => {
    if (!id || text === undefined) return;
    const t = setTimeout(() => setShown((s) => ({ ...s, [id]: s[id] + 1 })), 450 + Math.min(1100, text.length * 16));
    return () => clearTimeout(t);
  }, [id, text, id && shown[id]]); // eslint-disable-line react-hooks/exhaustive-deps

  // Follow the talk, unless you're reading something older.
  const following = useRef(true);
  const lines = value.log.reduce((n, t) => n + Math.min(t.lines.length, shown[t.id] ?? Infinity), 0);
  useEffect(() => {
    const el = box.current;
    if (el && following.current) el.scrollTop = el.scrollHeight;
  }, [lines, id, members.length]);

  const answer = (t: Talk, n: number) => {
    following.current = true;
    if (!calm()) setShown((s) => ({ ...s, [t.id]: t.lines.length + 1 }));
    void change(reply(t.id, n));
  };
  const say = (words: string) => {
    const name = `status-${Date.now()}`;
    following.current = true;
    if (words && !calm()) setShown((s) => ({ ...s, [name]: 1 }));
    void change(setStatus(words, facts.today, name));
  };

  const visible = value.log.filter((t) => shown[t.id] !== 0);
  return (
    <div className="chat">
      <section className="panel chat-main" aria-labelledby="talkH">
        <h2 id="talkH">Everyone</h2>
        {problem && (
          <p className="problem" role="alert">
            That didn’t save. Check your internet and try again.
          </p>
        )}
        <div
          className="talks"
          ref={box}
          role="log"
          tabIndex={0}
          aria-label="Messages"
          onScroll={(e) => {
            const el = e.currentTarget;
            following.current = el.scrollHeight - el.scrollTop - el.clientHeight < 90;
          }}
        >
          {visible.map((t, i) => (
            <Fragment key={t.id}>
              {t.day !== visible[i - 1]?.day && <p className="talk-day">{dayName(t.day, facts.today)}</p>}
              <TalkLines talk={t} upTo={shown[t.id] ?? Infinity} chat={chat} answer={t.day === facts.today ? answer : undefined} />
            </Fragment>
          ))}
          {next && next.by !== YOU && members.length > 0 && (
            <div className="message typing">
              <Avatar member={memberOf(members, next.by)} />
              <p className="said">
                <span className="sr">{chat.name(next.by)} is typing</span>
                <i />
                <i />
                <i />
              </p>
            </div>
          )}
        </div>
      </section>
      <div className="chat-side">
        <BiasPanel chat={chat} />
        <StatusPanel status={value.status?.day === facts.today ? value.status.text : ""} say={say} />
        <Online chat={chat} />
      </div>
    </div>
  );
}

function TalkLines({ talk, upTo, chat, answer }: { talk: Talk; upTo: number; chat: Chat; answer?: (t: Talk, n: number) => void }) {
  const [picking, setPicking] = useState<number | null>(null);
  const { value, change, members, name, tell } = chat;
  return (
    <>
      {talk.lines.slice(0, upTo).map((l, i) => {
        const key = `${talk.id}:${i}`;
        const mine = l.by === YOU;
        const again = i > 0 && talk.lines[i - 1].by === l.by;
        const member = mine || !members.length ? undefined : memberOf(members, l.by);
        return (
          <div key={key} className={`message${mine ? " mine" : ""}${again ? " again" : ""}`} style={{ "--her": COLORS[(member?.n ?? l.by) % COLORS.length] } as CSSProperties}>
            {!mine && <Avatar member={again ? undefined : member} />}
            <div>
              {!mine && !again && <b className="her-name">{name(l.by)}</b>}
              {mine ? (
                <p className="said">{l.text}</p>
              ) : (
                <button className="said" aria-expanded={picking === i} title="React" onClick={() => setPicking(picking === i ? null : i)}>
                  {tell(l.text)}
                  {value.hearts[key] && <span className="reacted">{value.hearts[key]}</span>}
                </button>
              )}
              {picking === i && (
                <span className="faces" role="group" aria-label="Reactions">
                  {FACES.map((f) => (
                    <button
                      key={f}
                      aria-pressed={value.hearts[key] === f}
                      onClick={() => {
                        setPicking(null);
                        void change(react(key, f));
                      }}
                    >
                      {f}
                    </button>
                  ))}
                </span>
              )}
            </div>
          </div>
        );
      })}
      {answer && talk.ask && upTo >= talk.lines.length && (
        <div className="answers">
          {talk.ask.map((a, n) => (
            <button key={a.say} onClick={() => answer(talk, n)}>
              {tell(a.say)}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

// Just the face, with her color behind it.
export function Avatar({ member }: { member: Member | undefined }) {
  const face = useFace(member?.who);
  if (!member) return <span className="avatar none" />;
  return (
    <span className="avatar" style={{ "--her": COLORS[member.n % COLORS.length] } as CSSProperties}>
      {face}
    </span>
  );
}

export function MissionLine({ chat }: { chat: Chat }) {
  const { bias, facts, members, name } = chat;
  if (!bias || members.length < 2) return null;
  return (
    <p className="mission" data-done={facts.mission?.done ? "" : undefined}>
      <Sprite art="crown" />
      <span>
        <b>{name(bias.n)}</b> is today’s bias.{" "}
        {facts.mission && (facts.mission.done ? "You did her mission!" : `Her mission for you: ${missionText(facts.mission.what)}.`)}
      </span>
    </p>
  );
}

function BiasPanel({ chat }: { chat: Chat }) {
  const { crown } = useDash();
  const { bias, facts, members, name } = chat;
  const face = useFace(bias?.who);
  if (!bias || members.length < 2) return null;
  return (
    <section className="panel" aria-labelledby="biasH">
      <h2 id="biasH">Bias of the day</h2>
      <div className="bias" style={{ "--her": COLORS[bias.n % COLORS.length] } as CSSProperties}>
        <span className="spot">{face}</span>
        <div>
          <p className="bias-name">{name(bias.n)}</p>
          {facts.mission && (
            <p>
              {facts.mission.done ? "Mission done. " : "Mission: "}
              {facts.mission.done ? "She’s so happy right now." : `${missionText(facts.mission.what)}.`}
            </p>
          )}
        </div>
      </div>
      <Link className="fancam-link" href={`/fancam#${bias.n}`}>
        Watch the fancam
      </Link>
      <form method="POST" action="/api/settings/bias">
        <button className="link" name="crown" value={crown ? "off" : "on"}>
          {crown ? "Take the crown off" : "Give the bias a crown"}
        </button>
      </form>
    </section>
  );
}

function StatusPanel({ status, say }: { status: string; say: (text: string) => void }) {
  const [text, setText] = useState("");
  const send = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    say(text);
    setText("");
  };
  return (
    <section className="panel" aria-labelledby="statusH">
      <h2 id="statusH">Your status</h2>
      <p className="sub">{status ? `“${status}”` : "Set one, they always have an opinion."}</p>
      <div className="views" role="group" aria-label="Status">
        {STATUSES.map((s) => (
          <button key={s} aria-pressed={s === status} onClick={() => say(s === status ? "" : s)}>
            {s}
          </button>
        ))}
      </div>
      <form className="new-note-end" onSubmit={send}>
        <input className="field" value={text} onChange={(e) => setText(e.target.value)} maxLength={LONGEST_STATUS} placeholder="Or your own" aria-label="Your own status" />
        <button className="btn">Set</button>
      </form>
    </section>
  );
}

// What each of them is up to when there's nothing to wait for.
const IDLE = [
  ["Looking out of the window", "Away, probably", "Listening to one song on repeat"],
  ["VERY ONLINE", "Practicing the choreo!!!", "Smiling at the wall"],
  ["Busy being looked at", "In my window moment", "Do not disturb (disturb)"],
  ["Baking something", "Knitting tiny scarves", "Here if you need me"],
  ["Winning", "Updating the spreadsheet", "Racing the elevator"],
  ["Eating", "Looking for snacks", "Inside a box"],
];
function Online({ chat }: { chat: Chat }) {
  const { members, pet, facts, name, change } = chat;
  const [editing, setEditing] = useState(false);
  if (members.length < 2 || !pet) return null;
  const asleep = pet.bed?.tucked || pet.bed?.phase === "asleep";
  const doing = (m: Member) => {
    if (asleep) return "Sleeping";
    const hers = (Object.keys(pet.workers) as (keyof typeof pet.workers)[]).filter((j) => pet.workers[j] === m.who);
    const wait = facts.waiting.find((j) => hers.includes(j));
    if (wait) return `Waiting for ${jobName(wait)}`;
    const job = facts.done.find((j) => hers.includes(j));
    if (job) return `Happy, ${jobName(job)} is done`;
    const idle = IDLE[m.n % IDLE.length];
    return idle[Number(facts.today.slice(-2)) % idle.length];
  };
  return (
    <section className="panel" aria-labelledby="onlineH">
      <h2 id="onlineH">Who’s here</h2>
      <ul className="online">
        {members.map((m) => (
          <li key={m.who}>
            <Avatar member={m} />
            {editing ? (
              <input className="field" defaultValue={name(m.n)} maxLength={LONGEST_NAME} aria-label={`Name of number ${m.n + 1}`} onBlur={(e) => e.target.value.trim() !== name(m.n) && void change(rename(m.n, e.target.value))} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
            ) : (
              <p>
                <b>{name(m.n)}</b>
                <span>{doing(m)}</span>
              </p>
            )}
          </li>
        ))}
      </ul>
      <button className="link" onClick={() => setEditing(!editing)}>
        {editing ? "Done" : "Change their names"}
      </button>
      {editing && <p className="sub">Leave one empty to get the old name back.</p>}
    </section>
  );
}
