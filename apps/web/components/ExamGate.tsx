"use client";

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { Bedtime } from "@/components/Bedtime";
import { useDash } from "@/components/Dash";
import { goToSleep } from "@/components/PetFrame";
import { Scene } from "@/components/Scene";
import type { Exam } from "@/lib/pet";
import { petStore } from "@/lib/stage";

type Moment = "eve" | "exam" | "after" | null;
const dayBefore = (day: string) => new Date(Date.parse(day) - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
function momentOf(exam: Exam, day: string, hour: number): Moment {
  if (day === dayBefore(exam.day)) return hour >= 20 ? "eve" : null;
  if (day !== exam.day) return null;
  return hour < 5 ? "eve" : hour < 17 ? "exam" : "after";
}

// The front page as usual, except on exam day and the evening before. Then it's
// just what you need. It follows the clock, so a page left open changes by itself.
export function ExamGate({ exam, preview, children }: { exam: Exam | null; preview?: string; children: ReactNode }) {
  const { day, hour } = useDash();
  const [hidden, setHidden] = useState(false);
  const shown = preview === "exam" || preview === "eve" || preview === "after" ? preview : exam && momentOf(exam, day, hour);
  if (!exam || !shown || hidden) return children;
  const title = { eve: "Pack your ID and sleep", exam: "You’ve got this!", after: "You did it!" }[shown];
  const sub = { eve: exam.time[0] ? `Tomorrow: ${exam.time[0]}` : "Tomorrow is the day.", exam: "Today is exam day.", after: "The exam is over. Go eat something good." }[shown];
  return (
    <>
      <Scene key={shown} title={title} sub={sub} tall cheer={shown !== "eve"} kind={shown === "eve" ? "You did the work. Now rest." : undefined} />
      <main className="wrap">
        {shown !== "after" && (
          <div className={`exam-day${shown === "eve" ? " one" : ""}`}>
            {shown === "exam" && (
              <section className="panel" aria-labelledby="whenH">
                <h2 id="whenH">Today</h2>
                <ul className="times">
                  {exam.time.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                <p className="place">
                  {exam.place || "No address yet. "}
                  {exam.place ? (
                    <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(exam.place)}`} target="_blank" rel="noreferrer">
                      Open the map
                    </a>
                  ) : (
                    <a href="/fun/habit-pet.html#examDay">Add it</a>
                  )}
                </p>
              </section>
            )}
            <section className="panel" aria-labelledby="bringH">
              <h2 id="bringH">{shown === "eve" ? "Pack this now" : "Take with you"}</h2>
              <Packing day={exam.day} list={exam.bring} />
              {shown === "eve" && <Sleep preview={!!preview} />}
            </section>
          </div>
        )}
        {shown === "after" && (
          <section className="panel wrapped-ready" aria-labelledby="roadH">
            <div>
              <h2 id="roadH">Your road to IELTS is Wrapped</h2>
              <p className="sub">Everything you did for this day, in one story.</p>
            </div>
            <Link className="btn" href="/wrapped?open=ielts">
              Open it
            </Link>
          </section>
        )}
        <p className="aside">
          {preview ? (
            <>
              This is a preview. The real one turns on by itself. <a href="/">Back to today</a>
            </>
          ) : (
            <button className="link" onClick={() => setHidden(true)}>
              Show the normal page
            </button>
          )}
        </p>
      </main>
    </>
  );
}

function Sleep({ preview }: { preview: boolean }) {
  const bed = useSyncExternalStore(petStore.subscribe, petStore.get, petStore.server)?.bed;
  if (bed?.tucked) return <Bedtime bed={bed} />;
  if (bed?.ready && !preview)
    return (
      <button className="btn" onClick={() => goToSleep(true)}>
        Packed. Going to sleep
      </button>
    );
  return <p className="sub">Then phone down, lights off.</p>;
}

// Ticks are only for this device: it's one evening and one morning.
function Packing({ day, list }: { day: string; list: string[] }) {
  const key = `packed-${day}`;
  const [packed, setPacked] = useState<string[]>([]);
  useEffect(() => {
    try {
      const old = JSON.parse(localStorage.getItem(key) ?? "[]");
      if (Array.isArray(old)) setPacked(old);
    } catch {}
  }, [key]);
  function tick(thing: string, on: boolean) {
    const next = on ? [...packed, thing] : packed.filter((x) => x !== thing);
    setPacked(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {}
  }
  if (!list.length) return <p className="sub">Your ID.</p>;
  return (
    <ul className="packing">
      {list.map((thing) => (
        <li key={thing}>
          <label>
            <input type="checkbox" checked={packed.includes(thing)} onChange={(e) => tick(thing, e.target.checked)} />
            <span>{thing}</span>
          </label>
        </li>
      ))}
    </ul>
  );
}
