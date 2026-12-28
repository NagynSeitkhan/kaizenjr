"use client";

import { useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { Cover } from "@/components/Brutal";
import { useDash } from "@/components/Dash";
import { Asks, memberOf, useMembers } from "@/components/Face";
import { nameOf } from "@/lib/chat";
import { comment, dateOf, madeUp, MEASURES, NAMED, rangesOf, READY, recordsOf, round, say, twinsOf, usable, type Day, type Measure, type Twin } from "@/lib/twins";
import { moveDay } from "@/lib/walk";

const SHOWN = 120; // faint dots on a line

function Said({ percent, day, names }: { percent: number; day: string; names: Record<string, string> }) {
  const { brutal } = useDash();
  const members = useMembers();
  const { by, text } = comment(percent, day);
  const who = memberOf(members, by);
  return who && !brutal ? (
    <Asks who={who.who}>
      <b>{nameOf({ names }, who.n)}:</b> {text}
    </Asks>
  ) : null;
}

// Both dates with the number between them.
function Pair({ a, b, percent, unreal }: { a: string; b: string; percent: number; unreal?: boolean }) {
  return (
    <p className="twin-pair" style={{ "--same": round(percent) } as CSSProperties}>
      <span data-key="one">{dateOf(a)}</span>
      <b>
        {round(percent)}%<small>alike</small>
      </b>
      <span data-key="two">{dateOf(b)}</span>
      {unreal && <i className="unreal">Made up</i>}
    </p>
  );
}

// One number of every day on a line, with the two days on it.
function Line({ m, days, a, b, low, high }: { m: Measure; days: Day[]; a?: number; b?: number; low: number; high: number }) {
  const at = (v: number) => `${2 + (96 * (v - low)) / (high - low || 1)}%`;
  return (
    <li>
      <h3>{NAMED[m]}</h3>
      <span data-key="one">{a === undefined ? "Not known" : say(m, a)}</span>
      <svg aria-hidden="true">
        <line x1="0" x2="100%" y1="50%" y2="50%" />
        {days.map((d) => d[m] !== undefined && <circle key={d.day} className="other" cx={at(d[m])} cy="50%" r="4" />)}
        {b !== undefined && <circle className="two" cx={at(b)} cy="50%" r="10" />}
        {a !== undefined && <circle className="one" cx={at(a)} cy="50%" r="6" />}
      </svg>
      <span data-key="two">{b === undefined ? "Not known" : say(m, b)}</span>
    </li>
  );
}

const list = (d: Day | undefined) =>
  d
    ? ([d.sleep !== undefined && `${say("sleep", d.sleep)} of sleep`, d.steps !== undefined && `${say("steps", d.steps)} steps`, d.list !== undefined && `${d.list}% of the list done`].filter(Boolean) as string[])
    : [];
const joined = (all: string[]) => (all.length < 2 ? all.join("") : `${all.slice(0, -1).join(", ")} and ${all.at(-1)}`);

export function TwinsPage({ days: real, today, names }: { days: Day[]; today: string; names: Record<string, string> }) {
  const [unreal, setUnreal] = useState(false);
  const days = useMemo(() => usable(unreal ? madeUp(today) : real), [unreal, real, today]);
  const ranges = useMemo(() => rangesOf(days), [days]);
  const records = useMemo(() => recordsOf(days), [days]);
  const [picked, setPicked] = useState<string | null>(null);
  const [other, setOther] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const day = days.find((d) => d.day === picked) ?? days.at(-1);
  const twins = useMemo(() => (day ? twinsOf(days, day.day, ranges) : []), [days, day, ranges]);
  const twin: Twin | undefined = twins.find((t) => t.day === other) ?? twins[0];
  const enough = days.length >= READY && day && twin;
  const show = (a: string, b: string | null = null) => {
    setPicked(a);
    setOther(b);
  };
  const jump = (a: string, b: string | null = null) => {
    show(a, b);
    heading.current?.focus();
    heading.current?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  const b = twin && days.find((d) => d.day === twin.day);
  const next = twin && moveDay(twin.day, 1);
  const after = next && next !== day?.day ? list(days.find((d) => d.day === next)) : [];
  const demo = (
    <button
      type="button"
      className="btn plain"
      aria-pressed={unreal}
      onClick={() => {
        setUnreal(!unreal);
        show("");
      }}
    >
      {unreal ? "Back to my real days" : "Show me with made-up days"}
    </button>
  );
  if (!enough)
    return (
      <section className="panel" aria-labelledby="twinH">
        <h2 id="twinH">Not enough days yet</h2>
        <p className="verdict">
          {days.length} of {READY} days so far.
        </p>
        <p className="sub">A day counts when at least three things about it are known: sleep, bedtime, steps, Instagram or your daily list. They come from your phone and the pet, so you don’t have to do anything.</p>
        <p className="row">{demo}</p>
      </section>
    );
  return (
    <>
      <section className="panel" aria-labelledby="twinH">
        <h2 id="twinH" ref={heading} tabIndex={-1}>
          {day.day === moveDay(today, -1) ? "Yesterday’s twin" : "Its closest twin"}
        </h2>
        <div className="row twin-pick">
          <label>
            Which day?{" "}
            <select className="field" value={day.day} onChange={(e) => show(e.target.value)}>
              {[...days].reverse().map((d) => (
                <option key={d.day} value={d.day}>
                  {d.day === moveDay(today, -1) ? "Yesterday" : dateOf(d.day)}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="btn plain" onClick={() => show(days.filter((d) => d !== day)[Math.floor(Math.random() * (days.length - 1))].day)}>
            Surprise me
          </button>
        </div>
        <div aria-live="polite">
          <Pair a={day.day} b={twin.day} percent={twin.percent} unreal={unreal} />
          <Said percent={twin.percent} day={day.day} names={names} />
        </div>
        <ul className="twin-lines">
          {MEASURES.filter((m) => day[m] !== undefined || b![m] !== undefined).map((m) => (
            <Line key={m} m={m} days={days.slice(-SHOWN)} a={day[m]} b={b![m]} low={ranges[m].low} high={ranges[m].high} />
          ))}
        </ul>
        <p className="keys twin-keys">
          <span data-key="one">{dateOf(day.day, true)}</span>
          <span data-key="two">{dateOf(twin.day, true)}</span>
          <span data-key="other">Your other days</span>
        </p>
        {twins.length > 1 && (
          <div className="views" role="group" aria-label="Compare it with">
            {twins.slice(0, 4).map((t) => (
              <button key={t.day} type="button" aria-pressed={t === twin} onClick={() => setOther(t.day)}>
                {dateOf(t.day, true)}, {round(t.percent)}%
              </button>
            ))}
          </div>
        )}
        {after.length > 0 && (
          <p>
            The day after {dateOf(twin.day, true)} had {joined(after)}.{day.day === moveDay(today, -1) && " That isn’t a prediction for today, but let’s see."}
          </p>
        )}
        {(unreal || usable(real).length < 30) && <p className="row">{demo}</p>}
      </section>
      {records && (
        <section className="panel" aria-labelledby="recordsH">
          <h2 id="recordsH">Records</h2>
          <dl className="totals twin-records">
            <div>
              <dt>Most alike ever</dt>
              <dd>
                <button type="button" className="link" onClick={() => jump(records.pair.b, records.pair.a)}>
                  {dateOf(records.pair.a, true)} and {dateOf(records.pair.b, true)}
                </button>
                , {round(records.pair.percent)}%
              </dd>
            </div>
            <div>
              <dt>The day like no other</dt>
              <dd>
                <button type="button" className="link" onClick={() => jump(records.lonely.day)}>
                  {dateOf(records.lonely.day, true)}
                </button>
                , its best twin is {round(records.lonely.percent)}%
              </dd>
            </div>
            <div>
              <dt>Any two days of yours</dt>
              <dd>{round(records.usual)}% on average</dd>
            </div>
          </dl>
        </section>
      )}
      <section className="panel" aria-labelledby="howH">
        <h2 id="howH">How it counts</h2>
        <p className="twin-how">
          It takes five numbers of each day: sleep, when you went to bed, steps, how often you opened Instagram, and how much of your daily list you did. For each one it looks how far apart the two days are, compared with your usual range. The average of that is the percent. Statisticians call it Gower’s similarity.
        </p>
        <p className="sub twin-how">
          {records && `Two random days of yours are already ${round(records.usual)}% alike, so only a much higher number means something. `}
          {usable(real).length < 30 && "With few days it’s mostly luck. After a month or two it gets good."}
        </p>
      </section>
    </>
  );
}

// Only on mornings when yesterday was almost a copy.
export function TwinToday({ yesterday, twin, names }: { yesterday: string; twin: Twin; names: Record<string, string> }) {
  return (
    <section className="panel" aria-labelledby="twinTodayH">
      <div className="panel-head">
        <h2 id="twinTodayH">Yesterday had a twin</h2>
        <Link href="/twins">Compare them</Link>
      </div>
      <div className="panel-body">
        <Cover line what="Show it">
          <Pair a={yesterday} b={twin.day} percent={twin.percent} />
          <Said percent={twin.percent} day={yesterday} names={names} />
        </Cover>
      </div>
    </section>
  );
}
