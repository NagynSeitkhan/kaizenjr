"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useCold } from "@/components/Brutal";
import { Story } from "@/components/Story";
import { hoursText } from "@/lib/nights";
import type { Week } from "@/lib/wrapped";
import { slidesOf, titleOf, weekName } from "@/lib/wrapped-story";

const SEEN = "wrapped-seen"; // the newest one opened on this device
const seen = () => {
  try {
    return localStorage.getItem(SEEN) ?? "";
  } catch {
    return "";
  }
};

export function WrappedReady({ sunday }: { sunday: string }) {
  const cold = useCold();
  const [on, setOn] = useState(false);
  useEffect(() => setOn(seen() < sunday), [sunday]);
  return on ? (
    <section className="panel wrapped-ready" aria-labelledby="readyH">
      <div>
        <h2 id="readyH">{cold("Your week is Wrapped")}</h2>
        <p className="sub">{cold("Sleep, steps, tasks, and a title you didn’t ask for.")}</p>
      </div>
      <Link className="btn" href={`/wrapped?week=${sunday}`}>
        Open it
      </Link>
    </section>
  ) : null;
}

export function WrappedPage({ weeks, open }: { weeks: Week[]; open: string }) {
  const [at, setAt] = useState(() => weeks.findIndex((w) => w.sunday === open));
  const newest = weeks[0]?.sunday;
  useEffect(() => {
    if (at !== 0 || !newest) return;
    try {
      if (seen() < newest) localStorage.setItem(SEEN, newest);
    } catch {}
  }, [at, newest]);
  if (weeks[at])
    return (
      <Story
        label={`Your week, ${weekName(weeks[at])}`}
        slides={slidesOf(weeks[at], weeks[at + 1])}
        close={() => {
          setAt(-1);
          history.replaceState(null, "", "/wrapped");
        }}
      />
    );
  if (!weeks.length)
    return (
      <section className="panel" aria-labelledby="noWeekH">
        <h2 id="noWeekH">No weeks yet</h2>
        <p className="sub">The first one comes on Sunday at 6 PM.</p>
      </section>
    );
  return (
    <section className="panel" aria-labelledby="weeksH">
      <h2 id="weeksH">Your weeks</h2>
      <p className="sub">A new one comes every Sunday at 6 PM.</p>
      <ul className="weeks">
        {weeks.map((w, i) => (
          <li key={w.sunday}>
            <button type="button" onClick={() => setAt(i)}>
              <b>{titleOf(w)[0]}</b>
              <span>{weekName(w)}</span>
              <small>{[w.things && `${w.things} done`, w.sleep && `${hoursText(w.sleep.average)} of sleep`, w.steps && `${w.steps.km.toFixed(1)} km`].filter(Boolean).join(", ")}</small>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
