"use client";

import { createContext, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Avatar, memberOf, useMembers } from "@/components/Face";
import { Sprite } from "@/components/Sprite";
import { nameOf, readChat } from "@/lib/chat";
import { play } from "@/lib/sound";
import { current, later, leftText, lineAt, MOST, progress, readTimer, readTimers, startTimer, stopTimer, TIMERS, type Kind, type Timer, type TimerSave } from "@/lib/timers";
import { useSave } from "@/lib/useSave";

const Info = createContext<{ value: TimerSave; change: (edit: (s: TimerSave) => TimerSave) => Promise<boolean>; problem: boolean } | null>(null);
const useTimers = () => useContext(Info)!;
const EMPTY = { version: 0, value: readTimers(null) };

// Lives around every page, so a timer goes on when you go somewhere else. They're
// asked for by the browser, because the login page is inside of this too.
export function Timers({ off, children }: { off: boolean; children: ReactNode }) {
  const { check, ...save } = useSave(TIMERS, readTimers, EMPTY);
  useEffect(() => {
    if (!off) void check();
  }, [off, check]);
  return <Info.Provider value={save}>{children}</Info.Provider>;
}

const useNow = (every: number) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const t = setInterval(tick, every);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [every]);
  return now;
};

/* ---------- The road under the header ---------- */
const DRAWN: Record<Kind, ["scooter" | "washer" | "broom" | "stopwatch", "house" | "basket" | "door" | "flag"]> = {
  food: ["scooter", "house"],
  laundry: ["washer", "basket"],
  friend: ["broom", "door"],
  other: ["stopwatch", "flag"],
};
const told = new Set<string>(); // finished ones this browser already cheered for

export function Road() {
  const { value } = useTimers();
  const now = useNow(1000);
  const running = current(value, now);
  if (!running.length) return null;
  return (
    <section className="road" aria-label="Your timers">
      <ul className="wrap">
        {running.map((t) => (
          <Lane key={t.id} timer={t} now={now} />
        ))}
      </ul>
    </section>
  );
}

function Lane({ timer, now }: { timer: Timer; now: number }) {
  const { change } = useTimers();
  const members = useMembers();
  const names = useNames();
  const over = now >= timer.to;
  const [what, goal] = DRAWN[timer.kind];
  const line = lineAt(timer, now);
  const member = memberOf(members, line.by);

  useEffect(() => {
    if (!over || told.has(`${timer.id}${timer.to}`)) return;
    told.add(`${timer.id}${timer.to}`);
    if (Date.now() - timer.to > 60_000) return; // it was over before you came
    play("party"); // only when your sounds are on
    // In another tab you see it on the tab itself.
    const title = document.title;
    document.title = `${timer.name}: now!`;
    const back = () => {
      if (document.hidden) return;
      document.title = title;
      document.removeEventListener("visibilitychange", back);
    };
    if (document.hidden) document.addEventListener("visibilitychange", back);
    else setTimeout(() => (document.title = title), 8000);
  }, [over, timer]);

  return (
    <li data-over={over ? "" : undefined}>
      {members.length > 0 && <Avatar member={member} />}
      <div className="lane-text">
        <p>
          <b>{timer.name}</b>, <span role="timer">{leftText(timer, now)}</span>
        </p>
        <p className="lane-says" aria-live="polite">
          {line.text.replace(/\{(\d)\}/g, (_, n) => names(Number(n)))}
        </p>
      </div>
      <div className="track" data-kind={timer.kind} aria-hidden="true">
        <span className="goer" style={{ left: `${(progress(timer, now) * 100).toFixed(2)}%` }}>
          <Sprite art={what} />
        </span>
        <span className="goal">
          <Sprite art={goal} />
        </span>
      </div>
      <div className="lane-buttons">
        <button onClick={() => void change(later(timer.id, Date.now()))} aria-label={`5 more minutes for ${timer.name}`}>
          +5 min
        </button>
        <button onClick={() => void change(stopTimer(timer.id))} aria-label={over ? `${timer.name} is done` : `Stop ${timer.name}`}>
          {over ? "Got it" : "Stop"}
        </button>
      </div>
    </li>
  );
}

// Your own names for them are in the chat's save, which isn't on every page. So the
// road asks once, and only when someone is waiting for something.
let asked: Promise<Record<string, string>> | null = null;
function useNames() {
  const [names, setNames] = useState<Record<string, string>>({});
  useEffect(() => {
    asked ??= fetch("/api/fun/chat")
      .then((r) => r.json())
      .then((d) => readChat(d.value).names)
      .catch(() => ((asked = null), {}));
    let here = true;
    void asked.then((n) => here && setNames(n));
    return () => void (here = false);
  }, []);
  return (n: number) => nameOf({ names }, n);
}

/* ---------- The page ---------- */
const QUICK = ["Food in 30 min", "Laundry 45 min", "Break 10 min", "Friend comes in 1 hour"];
export function TimerPage() {
  const { value, change, problem } = useTimers();
  const [text, setText] = useState("");
  const [wrong, setWrong] = useState("");
  const box = useRef<HTMLInputElement>(null);
  const start = (say: string) => {
    const now = Date.now();
    if (current(value, now).length >= MOST) return setWrong("Three at once is the most. Stop one first.");
    const t = readTimer(say, now, `${now.toString(36)}${Math.random().toString(36).slice(2, 6)}`);
    if (typeof t === "string") {
      setWrong(t);
      box.current?.focus();
      return;
    }
    setWrong("");
    setText("");
    void change(startTimer(t));
  };
  return (
    <section className="panel timer" aria-labelledby="timerH">
      <h2 id="timerH">What are you waiting for?</h2>
      {problem && (
        <p className="wrong" role="alert">
          That didn’t save. Check your internet and try again.
        </p>
      )}
      <form
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          start(text);
        }}
      >
        <label htmlFor="waitFor">Write what it is and when</label>
        <div className="timer-line">
          <input id="waitFor" ref={box} className="field" value={text} onChange={(e) => (setText(e.target.value), setWrong(""))} maxLength={80} placeholder="Food in 30 min" autoComplete="off" aria-describedby={wrong ? "waitWrong" : undefined} />
          <button className="btn" disabled={!text.trim()}>
            Start
          </button>
        </div>
        {wrong && (
          <p id="waitWrong" className="not-yet" role="alert">
            {wrong}
          </p>
        )}
      </form>
      <p className="timer-or">Or just tap one:</p>
      <div className="row">
        {QUICK.map((q) => (
          <button key={q} className="btn plain" onClick={() => start(q)}>
            {q}
          </button>
        ))}
      </div>
      <p className="sub">It’s at the top of every page and on all your devices. You only hear it if your sounds are on, and only while the dashboard is open.</p>
    </section>
  );
}
