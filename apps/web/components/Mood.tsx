"use client";

import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import Link from "next/link";
import { Cover } from "@/components/Brutal";
import { useDash } from "@/components/Dash";
import { askAbout, feel, MOOD, moodOf, MOODS, readMood, say, tidy, WORDS, type Level, type Mood, type MoodSave } from "@/lib/mood";
import { useSave, type Saved } from "@/lib/useSave";
import { moveDay } from "@/lib/walk";

export const paint = (m: Level) => ({ "--mood": `var(--mood-${m})` }) as CSSProperties;

// Five colors to press, and a line of words if you want.
export function PickMood({ day, had, change, autoFocus }: { day: string; had?: Mood; change: (edit: (s: MoodSave) => MoodSave) => Promise<boolean>; autoFocus?: boolean }) {
  const [text, setText] = useState(had?.note ?? "");
  useEffect(() => setText(had?.note ?? ""), [had?.note]); // from another device too
  const save = (e?: FormEvent) => {
    e?.preventDefault();
    if (had && tidy(text) !== (had.note ?? "")) void change(say(day, text));
  };
  return (
    <>
      <div className="moods" role="group" aria-label="How was it?">
        {MOODS.map(({ m, name }, i) => (
          <button key={m} type="button" style={paint(m)} aria-pressed={had?.m === m} autoFocus={autoFocus && (had ? had.m === m : i === 0)} onClick={() => void change(feel(day, m))}>
            <i aria-hidden="true" />
            <span>{name}</span>
          </button>
        ))}
      </div>
      {had && (
        <form className="mood-note" onSubmit={save}>
          <input className="field" value={text} maxLength={WORDS} onChange={(e) => setText(e.target.value)} onBlur={() => save()} placeholder="Why? Only if you want" aria-label="Why was it like that? Only if you want" />
          {tidy(text) !== (had.note ?? "") && <button className="btn">Save</button>}
        </form>
      )}
    </>
  );
}

/* ---------- On Today ---------- */
export function MoodToday({ first }: { first: Saved<MoodSave> }) {
  const { day: today, hour } = useDash();
  const { value, change, problem } = useSave(MOOD, readMood, first);
  // The day it asks about stays while you're writing, even after you picked a color.
  const asks = askAbout(value, today, moveDay(today, -1), hour);
  const [held, setHeld] = useState<{ day: string; on: string } | null>(null);
  const [open, setOpen] = useState(false);
  const day = held?.on === today ? held.day : asks;
  const had = value.days[day];
  const yesterday = day !== today;
  const small = had && !open && !held;
  return (
    <section className="panel mood-today" aria-labelledby="moodH">
      <div className="panel-head">
        <h2 id="moodH">{yesterday ? "How was yesterday?" : "How was today?"}</h2>
        <Link href="/year?map=moods">The whole year</Link>
      </div>
      <div className="panel-body">
        {problem && (
          <p className="problem" role="alert">
            That didn’t save. Check your internet and try again.
          </p>
        )}
        <Cover line what="Show it">
          {small ? (
            <div className="mood-kept" style={paint(had.m)}>
              <i aria-hidden="true" />
              <p>
                <b>{moodOf(had.m).name}</b>
                {had.note && <span>{had.note}</span>}
              </p>
              <button type="button" className="link" onClick={() => setOpen(true)}>
                Change it
              </button>
            </div>
          ) : (
            <>
              <PickMood
                key={day}
                day={day}
                had={had}
                autoFocus={open}
                change={(edit) => {
                  setHeld({ day, on: today });
                  return change(edit);
                }}
              />
              {had && (
                <button
                  type="button"
                  className="link"
                  onClick={() => {
                    setHeld(null);
                    setOpen(false);
                  }}
                >
                  {yesterday ? "Done, now today" : "Done"}
                </button>
              )}
            </>
          )}
        </Cover>
      </div>
    </section>
  );
}

/* ---------- In Wrapped ---------- */
// 0 is a day without a color.
export function MoodSquares({ of }: { of: (Level | 0)[] }) {
  return (
    <span className="story-moods" role="img" aria-label={of.map((m) => (m ? moodOf(m).name : "no color")).join(", ")}>
      {of.map((m, i) => (
        <i key={i} style={m ? paint(m) : undefined} />
      ))}
    </span>
  );
}
