import Link from "next/link";
import { hoursText } from "@/lib/nights";

const DAY = { timeZone: "UTC" } as const;
// How long you slept on each of the last nights, from Sleep Focus on your iPhone and
// without the time until you fell asleep.
export function SleepWeek({ nights }: { nights: { day: string; minutes: number | null }[] }) {
  const known = nights.flatMap((n) => n.minutes ?? []);
  if (!known.length) return null;
  const top = Math.max(9 * 60, ...known);
  const average = Math.round(known.reduce((a, b) => a + b, 0) / known.length);
  return (
    <section className="panel week-extra" aria-labelledby="sleepH">
      <div className="panel-head">
        <h2 id="sleepH">Sleep</h2>
        <Link href="/numbers">Sleep and scores</Link>
      </div>
      <p className="sub">
        About {hoursText(average)} a night{known.length < nights.length ? `, from ${known.length} ${known.length === 1 ? "night" : "nights"}` : ""}
      </p>
      <ol className="sleep-week">
        {nights.map(({ day, minutes }) => {
          const date = new Date(`${day}T12:00:00Z`);
          return (
            <li key={day}>
              <span className="hours">{minutes === null ? <span className="sr">not tracked</span> : `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`}</span>
              <i style={{ height: `${minutes === null ? 0 : Math.max(4, Math.round((130 * minutes) / top))}px` }} />
              <span title={date.toLocaleDateString("en-US", { ...DAY, month: "long", day: "numeric" })}>{date.toLocaleDateString("en-US", { ...DAY, weekday: "short" })}</span>
            </li>
          );
        })}
      </ol>
      <p className="sub">
        Sleep Focus only knows when you went to bed, so the time until you fell asleep is taken off. <Link href="/settings#phone">Change how long that is</Link>
      </p>
    </section>
  );
}
