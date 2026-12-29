"use client";

import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import { useDash } from "@/components/Dash";
import { memberOf, useFace, useMembers, type Member } from "@/components/Face";
import { COLORS, nameOf } from "@/lib/chat";
import { toast } from "@/lib/stage";
import { addOwn, beforeOf, dropOwn, PUSH, pushOf, readShow, script, setPush, SHOW, showDone, split, TALK, todaysShow, type Ask, type Episode, type ShowSave } from "@/lib/talkshow";
import { useSave, type Saved } from "@/lib/useSave";

// What a good answer has, and when to go on to the next part of it.
const PARTS = [
  { name: "Answer", from: 0, say: "Say what you think first." },
  { name: "Reason", from: 12, say: "Why? Give one reason." },
  { name: "Example", from: 28, say: "Now an example, from your life or your country." },
  { name: "Other side", from: 46, say: "What would someone else say? Then finish." },
];
const AFTER = [
  { name: "Your answer", from: 0, say: "Quick! Say the first thing you think." },
  { name: "And why", from: 9, say: "Now say why." },
];
interface Live {
  episode: Episode;
  asks: Ask[];
  n: number;
  push: boolean; // they've heard the answer, and ask more
  since: number | null; // when you started to talk
  secs: number; // from the questions before
  over: boolean;
}

export function TalkShow({ first, names }: { first: Saved<ShowSave>; names: Record<string, string> }) {
  const { value, change, problem } = useSave(SHOW, readShow, first);
  const { day } = useDash();
  const [live, setLive] = useState<Live | null>(null);
  const episode = todaysShow(value, day);
  const today = value.done.some((d) => d.day === day);
  const name = (n: number) => nameOf({ names }, n);
  const waiting = value.mine.filter((q) => !q.asked).length;

  const start = (e: Episode) => setLive({ episode: e, asks: script(e, value), n: 0, push: false, since: null, secs: 0, over: false });
  const next = (skip = false) => {
    if (!live) return;
    const secs = live.secs + (live.since && !skip ? (performance.now() - live.since) / 1000 : 0);
    if (!skip && !live.push && value.push && live.asks[live.n].push) return setLive({ ...live, push: true, since: performance.now(), secs });
    const over = live.n + 1 >= live.asks.length;
    setLive({ ...live, n: over ? live.n : live.n + 1, push: false, since: null, secs, over });
    if (over) void change(showDone(live.episode.id, Math.round(secs), day, live.asks.flatMap((a) => a.own ?? [])));
  };

  const trouble = problem && (
    <p className="problem" role="alert">
      That didn’t save. Check your internet and try again.
    </p>
  );
  if (live && !live.over) return <Stage key={`${live.n}${live.push}`} live={live} day={day} name={name} talk={() => setLive({ ...live, since: performance.now() })} pushes={value.push} next={next} quit={() => setLive(null)} />;

  return (
    <>
      {trouble}
      <section className="panel show-start" aria-labelledby="showH">
        <h2 id="showH">{live ? "What a guest!" : today ? "Another episode?" : `Tonight: ${episode.name.toLowerCase()}`}</h2>
        <Hosts />
        {live ? (
          <p>
            {live.secs >= 1 ? `You talked for ${long(live.secs)} about ${live.episode.name.toLowerCase()}. ` : ""}
            {live.secs >= 120 ? "The audience is standing. Bun is standing on a chair." : "Next time try to talk a little longer. One reason and one example do the trick."}
          </p>
        ) : (
          <p>
            {today ? `The next one is about ${episode.name.toLowerCase()}. ` : ""}Four questions like in Part 3{waiting ? `, ${waiting === 1 ? "1 of your own" : "2 of your own"}` : ""}, and a bonus from {name(5)}. Answer out loud, about a minute each.
          </p>
        )}
        <label className="push">
          <input type="checkbox" checked={value.push} onChange={(e) => void change(setPush(e.target.checked))} />
          <span>
            <b>But why?</b> After each answer they ask one more thing, and you have no time to think.
          </span>
        </label>
        <div className="row">
          <button className="btn" onClick={() => start(episode)}>
            {live || today ? `Next: ${episode.name.toLowerCase()}` : "Go on stage"}
          </button>
        </div>
        <p className="sub">
          Nobody records you here. For the whole test use <a href="/fun/speaking-roulette.html">Speaking practice</a>.
        </p>
      </section>
      <Found value={value} change={change} />
    </>
  );
}
const long = (secs: number) => {
  const s = Math.round(secs);
  const m = Math.floor(s / 60);
  const count = (n: number, what: string) => `${n} ${what}${n === 1 ? "" : "s"}`;
  return m ? `${count(m, "minute")}${s % 60 ? ` ${count(s % 60, "second")}` : ""}` : count(s, "second");
};

function Hosts({ on }: { on?: Member }) {
  return (
    <ul className="hosts" aria-hidden="true">
      {useMembers().map((m) => (
        <Host key={m.who} member={m} on={!on || on.n === m.n} />
      ))}
    </ul>
  );
}
function Host({ member, on }: { member: Member; on: boolean }) {
  return (
    <li data-on={on ? "" : undefined} style={{ "--her": COLORS[member.n % COLORS.length] } as CSSProperties}>
      {useFace(member.who)}
    </li>
  );
}

function Stage({ live, day, name, talk, pushes, next, quit }: { live: Live; day: string; name: (n: number) => string; talk: () => void; pushes: boolean; next: (skip?: boolean) => void; quit: () => void }) {
  const ask = live.asks[live.n];
  const host = memberOf(useMembers(), ask.by);
  const [secs, setSecs] = useState(0);
  const { since } = live;
  useEffect(() => {
    if (since === null) return;
    const t = setInterval(() => setSecs((performance.now() - since) / 1000), 200);
    return () => clearInterval(t);
  }, [since]);
  const parts = live.push ? AFTER : PARTS;
  const full = live.push ? PUSH : TALK;
  const part = parts.findLastIndex((p) => secs >= p.from);
  return (
    <section className="panel show" aria-labelledby="showH">
      <div className="panel-head">
        <h2 id="showH">{live.push ? "But why?" : ask.bonus ? "Bonus question" : ask.own ? "A question from the audience" : `${live.episode.name}`}</h2>
        <button className="link" onClick={quit}>
          Leave
        </button>
      </div>
      <Hosts on={host} />
      <p className="host-says">
        <b>{name(ask.by)}:</b> {live.push ? pushOf(ask.by, day, live.n) : ask.own ? (ask.by === 1 ? "SOMEONE SENT US THIS ONE!!!" : "someone sent us this one, sweetie") : beforeOf(ask.by, day, live.n)}
      </p>
      {live.push && <p className="asked">{ask.text}</p>}
      <p className="question">{live.push ? ask.push : ask.text}</p>
      <ol className="parts-bar" data-push={live.push || undefined} aria-label="Parts of an answer">
        {parts.map((p, i) => {
          const end = parts[i + 1]?.from ?? full;
          return (
            <li key={p.name} data-now={since !== null && i === part ? "" : undefined}>
              <span className="fill">
                <i style={{ width: `${Math.min(1, Math.max(0, (secs - p.from) / (end - p.from))) * 100}%` }} />
              </span>
              {p.name}
            </li>
          );
        })}
      </ol>
      <p className="nudge" aria-live="polite">
        {since === null ? "Think for a moment, then start." : secs >= full ? (live.push ? "That’s enough. Next!" : "That’s a full answer. Stop when you’re ready.") : parts[part].say}
      </p>
      <div className="row">
        {since === null ? (
          <button className="btn" onClick={talk}>
            Start talking
          </button>
        ) : (
          <button className="btn" onClick={() => next()}>
            {pushes && ask.push && !live.push ? "Done" : live.n + 1 < live.asks.length ? "Done, next question" : "Done, end the show"}
          </button>
        )}
        {since === null && (
          <button className="btn plain" onClick={() => next(true)}>
            Skip
          </button>
        )}
      </div>
      <p className="sub">
        {live.push ? "Still question" : "Question"} {live.n + 1} of {live.asks.length}
      </p>
    </section>
  );
}

// Questions you found somewhere yourself.
function Found({ value, change }: { value: ShowSave; change: (edit: (s: ShowSave) => ShowSave) => Promise<boolean> }) {
  const [text, setText] = useState("");
  const add = (e: FormEvent) => {
    e.preventDefault();
    const stamp = Date.now().toString(36);
    const list = split(text).map((t, i) => ({ id: `${stamp}-${i}`, text: t }));
    if (!list.length) return;
    setText("");
    void change(addOwn(list)).then((ok) => ok && toast(list.length === 1 ? "Saved. They’ll ask you in the next show." : `${list.length} questions saved. Two of them come in every show.`));
  };
  return (
    <section className="panel" aria-labelledby="foundQ">
      <h2 id="foundQ">I found a good question</h2>
      <p>Paste it here, and they’ll ask you in the next show. For more than one, put each on its own line.</p>
      <form className="sentence" onSubmit={add}>
        <label htmlFor="foundText">Your questions</label>
        <textarea id="foundText" className="field" rows={3} maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} />
        <div className="row">
          <button className="btn" disabled={!text.trim()}>
            Save
          </button>
        </div>
      </form>
      {value.mine.length > 0 && (
        <ul className="found">
          {value.mine.map((q) => (
            <li key={q.id}>
              <span>
                {q.text} {q.asked && <i className="sub">You answered this one.</i>}
              </span>
              <button className="link" onClick={() => void change(dropOwn(q.id))} aria-label={`Remove “${q.text}”`}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="sub where">
        Good places to look: <a href="https://engnovate.com/ielts-speaking-tests/">Engnovate</a>, the <a href="https://ielts.org/take-a-test/preparation-resources/sample-test-questions/academic-test">official samples</a> and the{" "}
        <a href="https://takeielts.britishcouncil.org/take-ielts/prepare/free-ielts-practice-tests/speaking">British Council</a>. What you paste is only in your own save.
      </p>
    </section>
  );
}
