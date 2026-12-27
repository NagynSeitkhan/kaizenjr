"use client";

import { useDash } from "@/components/Dash";
import type { Patch } from "@/lib/patches";

const date = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric" });
const SECRET = /squad|bunn|\bBun\b|carrot|Luna|Sunny|Violet|Coco|Mango|\bpets?\b|lightstick|six characters|hosts|idol/i;

export function PatchNotes({ list, failed }: { list: Patch[]; failed: boolean }) {
  const { brutal } = useDash();
  return (
    <>
      {failed && <p className="sub">GitHub isn’t answering right now, so the newest notes may be missing.</p>}
      {list.map((p, i) => (
        <section className="panel patch" key={`${p.day}${p.name}`} aria-labelledby={`patch${i}`}>
          <div className="panel-head">
            <h2 id={`patch${i}`}>{brutal ? `Update ${list.length - i}` : p.name}</h2>
            <span className="patch-day">{brutal ? date(p.day) : `Update ${list.length - i}, ${date(p.day)}`}</span>
          </div>
          <ul>
            {p.notes.map(([kind, text]) => (
              <li key={text} data-kind={kind.split(" ")[0].toLowerCase()}>
                <b>{kind}</b>
                {/* The serious look can't say who did it. */}
                {brutal && SECRET.test(text) ? <span className="blackout" style={{ width: `${Math.min(100, text.length * 0.9)}%` }} role="img" aria-label="Removed" /> : <span>{text}</span>}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
