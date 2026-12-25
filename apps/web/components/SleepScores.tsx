"use client";

import { useEffect, useRef, useState } from "react";
import type { Point, View } from "@/lib/numbers";

const VIEWS: [View, string, string][] = [
  ["list", "Daily list", "how much of your list you finished"],
  ["reading", "Reading", "right answers in Reading"],
  ["listening", "Listening", "right answers in Listening"],
  ["writing", "Writing", "your Writing band"],
  ["speaking", "Speaking", "your Speaking band"],
];
const GOOD = 7; // hours
const ENOUGH = 3; // days on each side before it says anything
const H = 300;
const BOX = { left: 52, right: 14, top: 26, bottom: 44 };

const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
const dayName = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" });
const hoursOf = (h: number) => `${Math.floor(Math.round(h * 60) / 60)} h ${Math.round(h * 60) % 60} min`;

// Every dot is a day: how long you slept before it, and how it went.
export function SleepScores({ points }: { points: Record<View, Point[]> }) {
  const [view, setView] = useState<View>("list");
  const [on, setOn] = useState<number | null>(null);
  // Drawn at the width it really has, so it's as readable on a phone.
  const [W, setW] = useState(640);
  const plot = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const size = new ResizeObserver(([e]) => setW(Math.max(260, Math.round(e.contentRect.width))));
    size.observe(plot.current!);
    return () => size.disconnect();
  }, []);
  const list = points[view];
  const band = view === "writing" || view === "speaking";
  const what = VIEWS.find(([v]) => v === view)![2];
  const show = (v: number) => (band ? `band ${(Math.round(v * 10) / 10).toString()}` : `${Math.round(v)}%`);

  const hours = list.map((p) => p.hours);
  const from = Math.min(4, Math.floor(Math.min(...hours, 4)));
  const to = Math.max(10, Math.ceil(Math.max(...hours, 10)));
  const [low, high, ticks] = band ? [3, 9, [3, 5, 7, 9]] : [0, 100, [0, 25, 50, 75, 100]];
  const x = (h: number) => BOX.left + ((h - from) / (to - from)) * (W - BOX.left - BOX.right);
  const y = (v: number) => BOX.top + (1 - (Math.max(low, v) - low) / (high - low)) * (H - BOX.top - BOX.bottom);

  const less = list.filter((p) => p.hours < GOOD).map((p) => p.value);
  const more = list.filter((p) => p.hours >= GOOD).map((p) => p.value);
  const known = less.length >= ENOUGH && more.length >= ENOUGH;
  const gap = known ? mean(more) - mean(less) : 0;
  const same = Math.abs(gap) < (band ? 0.25 : 5);
  const missing = [less.length < ENOUGH && `${ENOUGH - less.length} more after a shorter one`, more.length < ENOUGH && `${ENOUGH - more.length} more after 7 hours or longer`].filter(Boolean).join(" and ");
  const says = known
    ? same
      ? `About the same so far: ${show(mean(more))} after 7 hours or more, ${show(mean(less))} after less.`
      : `You do ${gap > 0 ? "better" : "worse"} after 7 hours or more: ${show(mean(more))} on average, and ${show(mean(less))} after less.`
    : `Not enough days to compare yet. I need ${missing}.`;
  const point = on === null ? null : list[on];

  return (
    <section className="panel" aria-labelledby="scoresH">
      <h2 id="scoresH">Sleep and scores</h2>
      <p className="verdict">{says}</p>
      <div className="views" role="group" aria-label="Compare sleep with">
        {VIEWS.map(([v, name]) => (
          <button key={v} aria-pressed={v === view} disabled={!points[v].length && v !== "list"} onClick={() => (setView(v), setOn(null))}>
            {name}
          </button>
        ))}
      </div>
      <div className="plot" ref={plot} onPointerLeave={() => setOn(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Hours of sleep and ${what}. ${says}`}>
          {ticks.map((t) => (
            <g key={t}>
              <path className="grid" d={`M${BOX.left} ${y(t)}H${W - BOX.right}`} />
              <text x={BOX.left - 9} y={y(t) + 5} textAnchor="end">
                {band ? t : `${t}%`}
              </text>
            </g>
          ))}
          {Array.from({ length: to - from + 1 }, (_, i) => from + i).map((h) => (
            <text key={h} x={x(h)} y={H - BOX.bottom + 21} textAnchor="middle">
              {h}
            </text>
          ))}
          <text x={(BOX.left + W - BOX.right) / 2} y={H - 4} textAnchor="middle">
            Hours of sleep the night before
          </text>
          <path className="split" d={`M${x(GOOD)} ${BOX.top - 8}V${H - BOX.bottom}`} />
          {known &&
            [
              [x(from), x(GOOD) - 6, mean(less)],
              [x(GOOD) + 6, x(to), mean(more)],
            ].map(([a, b, v]) => <path key={a} className="mean" d={`M${a} ${y(v)}H${b}`} />)}
          {list.map((p, i) => (
            <g key={`${p.day}${i}`} onPointerEnter={() => setOn(i)} onClick={() => setOn(i)}>
              <circle cx={x(p.hours)} cy={y(p.value)} r="16" fill="transparent" />
              <circle className="dot" cx={x(p.hours)} cy={y(p.value)} r={i === on ? 9 : 7} />
            </g>
          ))}
        </svg>
        {!list.length && <p className="nothing">The first dot comes the day after your first tracked night.</p>}
        {point && (
          <p className="tip" style={{ left: `${(100 * x(point.hours)) / W}%`, top: `${(100 * y(point.value)) / H}%` }} data-side={point.hours > (from + to) / 2 ? "left" : "right"}>
            <b>{dayName(point.day)}</b> {hoursOf(point.hours)} of sleep, {point.text}
          </p>
        )}
      </div>
      {known && <p className="sub">The thick lines are the averages on each side of 7 hours. A few days can still be luck, so give it time.</p>}
      {list.length > 0 && (
        <details>
          <summary>See it as a table</summary>
          <table>
            <thead>
              <tr>
                <th scope="col">Day</th>
                <th scope="col">Sleep before</th>
                <th scope="col">Result</th>
              </tr>
            </thead>
            <tbody>
              {[...list].reverse().map((p, i) => (
                <tr key={i}>
                  <th scope="row">{dayName(p.day)}</th>
                  <td>{hoursOf(p.hours)}</td>
                  <td>{p.text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </section>
  );
}
