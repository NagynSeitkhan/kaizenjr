"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Cover } from "@/components/Brutal";
import { useDash } from "@/components/Dash";
import { Asks, memberOf, useMembers } from "@/components/Face";
import { nameOf } from "@/lib/chat";
import { bunSays, CAUSES, check, dayText, explain, FACTORY, LOCKED, LONGEST, madeUp, measureAgain, openAlarms, QC, readQc, say, TITLES, TRIAL, WHATS, why, type Alarm, type Checked, type Line, type QcSave, type What } from "@/lib/qc";
import { useSave, type Saved } from "@/lib/useSave";
import { moveDay } from "@/lib/walk";

const BUN = 5;
const Problem = () => (
  <p className="problem" role="alert">
    That didn’t save. Check your internet and try again.
  </p>
);

function Said({ text, names }: { text: string; names: Record<string, string> }) {
  const { brutal } = useDash();
  const who = memberOf(useMembers(), BUN);
  return who && !brutal ? (
    <Asks who={who.who}>
      <b>{nameOf({ names }, who.n)}:</b> {text}
    </Asks>
  ) : null;
}

/* ---------- The line, with the last seven days on it ---------- */
const STATES = { passed: "Passed", held: "On hold", explained: "Explained", empty: "No sample" };
function Belt({ line, save, checked, stopped }: { line: Line; save: QcSave; checked: Checked[]; stopped: boolean }) {
  const days = Array.from({ length: 7 }, (_, i) => moveDay(line.today, -1 - i)).map((day) => {
    const held = checked.some((c) => c.alarms.some((a) => a.day === day));
    const explained = WHATS.some((w) => save.causes[`${w} ${day}`]);
    const known = WHATS.some((w) => line.samples[w].some((s) => s.day === day));
    return { day, state: (held ? "held" : explained ? "explained" : known ? "passed" : "empty") as keyof typeof STATES };
  });
  const boxes = days.map(({ day, state }) => (
    <li key={day} data-state={state}>
      <span className="carton">
        <b>{STATES[state]}</b>
      </span>
      <span>{dayText("steps", day, true)}</span>
    </li>
  ));
  return (
    <div className="conveyor" data-stopped={stopped || undefined}>
      <div className="conveyor-track">
        <ol>{boxes}</ol>
        <ol aria-hidden="true">{boxes}</ol>
      </div>
      <i aria-hidden="true" />
    </div>
  );
}

function Hold({ alarm, checked, change, now }: { alarm: Alarm; checked: Checked; change: (edit: (s: QcSave) => QcSave) => void; now: () => void }) {
  const { brutal } = useDash();
  const [own, setOwn] = useState("");
  const title = `${TITLES[alarm.what]}, ${dayText(alarm.what, alarm.day).replace("Night", "night")}`;
  const tell = (cause: string) => {
    change(explain(alarm.what, alarm.day, cause));
    now();
  };
  return (
    <li>
      <h3>
        {title}: {say(alarm.what, alarm.value)}
      </h3>
      <p>{why(alarm, checked.limits!)}</p>
      <div className="causes" role="group" aria-label={`What happened? ${title}`}>
        <span>What happened?</span>
        {(brutal ? [...CAUSES.slice(0, -1), "Unknown"] : CAUSES).map((c) => (
          <button key={c} type="button" onClick={() => tell(c)}>
            {c}
          </button>
        ))}
      </div>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          if (own.trim()) tell(own);
        }}
      >
        <input className="field" value={own} maxLength={LONGEST} onChange={(e) => setOwn(e.target.value)} placeholder="Something else" aria-label={`Another reason for ${title}`} />
        <button className="btn plain">Write it down</button>
      </form>
      {alarm.kind === "run" && (
        <p>
          If this is your new normal,{" "}
          <button type="button" className="link" onClick={() => (change(measureAgain(alarm.what, alarm.from)), now())}>
            make new limits from {dayText("steps", alarm.from, true)}
          </button>
          .
        </p>
      )}
    </li>
  );
}

// Everything about the line itself. Also the box on Today, when it has stopped.
function LinePanel({ line, save, change, names, link }: { line: Line; save: QcSave; change: (edit: (s: QcSave) => QcSave) => void; names: Record<string, string>; link?: boolean }) {
  const { brutal } = useDash();
  const heading = useRef<HTMLHeadingElement>(null);
  const checked = WHATS.map((w) => check(w, line, save));
  const open = openAlarms(line, save);
  const stopped = open.length > 0;
  const measuring = !checked.some((c) => c.limits);
  const body = (
    <>
      <Belt line={line} save={save} checked={checked} stopped={stopped} />
      <Said names={names} text={bunSays(line, checked, open)} />
      {brutal && !stopped && <p className="verdict">{measuring ? "Not enough samples for limits yet." : "Every sample is inside its limits."}</p>}
      {stopped && (
        <ul className="on-hold">
          {open.map((a) => (
            <Hold key={`${a.what}${a.day}`} alarm={a} checked={checked.find((c) => c.what === a.what)!} change={change} now={() => heading.current?.focus()} />
          ))}
        </ul>
      )}
    </>
  );
  return (
    <section className="panel qc-line" aria-labelledby="lineH">
      <div className="panel-head">
        <h2 id="lineH" ref={heading} tabIndex={-1}>
          {stopped ? "The line has stopped" : measuring ? "The line is warming up" : "The line is running"}
        </h2>
        {link && <Link href="/qc">See the charts</Link>}
      </div>
      <div className="panel-body">
        {link ? (
          <Cover line what="Show why">
            {body}
          </Cover>
        ) : (
          body
        )}
      </div>
    </section>
  );
}
export function QcToday({ line, first, names }: { line: Line; first: Saved<QcSave>; names: Record<string, string> }) {
  const { value, change, problem } = useSave(QC, readQc, first);
  return (
    <>
      {problem && <Problem />}
      <LinePanel line={line} save={value} change={(e) => void change(e)} names={names} link />
    </>
  );
}

/* ---------- The control chart ---------- */
const DAY = 864e5;
const SHOWN = 45; // days
const at = (day: string) => Date.parse(day) / DAY;
const STEPS_OF: Record<What, number[]> = { sleep: [30, 60, 120, 180, 240], steps: [500, 1000, 2000, 2500, 5000, 10000, 20000], opens: [1, 2, 5, 10, 20, 50, 100] };
const tickText = (what: What, v: number) => (what === "sleep" ? `${v / 60} h` : v.toLocaleString("en-US"));

function Chart({ c, save, unreal }: { c: Checked; save: QcSave; unreal: boolean }) {
  const [on, setOn] = useState<string | null>(null);
  const [W, setW] = useState(900);
  const plot = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const size = new ResizeObserver(([e]) => setW(Math.max(260, Math.round(e.contentRect.width))));
    size.observe(plot.current!);
    return () => size.disconnect();
  }, []);
  const small = W < 560;
  const H = small ? 300 : 360;
  const box = { left: 56, right: small ? 12 : 128, top: 24, bottom: 34 };
  const last = c.all.length ? at(c.all.at(-1)!.day) : 0;
  const list = c.all.filter((s) => at(s.day) > last - SHOWN);
  const from = Math.min(list.length ? at(list[0].day) : 0, last - 13);
  const l = c.limits;
  const values = [...list.map((s) => s.value), ...(l ? [l.upper, l.lower ?? 0] : [])];
  const [least, most] = [Math.min(...values), Math.max(...values)];
  const room = (most - least || most || 1) * 0.08;
  const step = STEPS_OF[c.what].find((s) => (most - least + 2 * room) / s <= 5) ?? STEPS_OF[c.what].at(-1)!;
  const low = Math.max(0, Math.floor((least - room) / step) * step);
  const high = Math.ceil((most + room) / step) * step;
  const x = (day: string) => box.left + 10 + ((at(day) - from) / Math.max(1, last - from)) * (W - box.left - box.right - 20);
  const y = (v: number) => box.top + (1 - (v - low) / (high - low || 1)) * (H - box.top - box.bottom);
  const right = W - box.right;
  const alarm = (day: string) => c.alarms.find((a) => a.day === day);
  const lines = l ? ([["Upper limit", l.upper, "limit"], ["Average", l.mean, "middle"], ...(l.lower === null ? [] : [["Lower limit", l.lower, "limit"]])] as [string, number, string][]) : [];
  const picked = list.find((s) => s.day === on);
  const cause = picked && save.causes[`${c.what} ${picked.day}`];
  // Few enough dates that they never touch.
  const every = Math.max(1, Math.ceil(((last - from) * 70) / Math.max(1, W - box.left - box.right)));
  const dates = Array.from({ length: Math.floor((last - from) / every) + 1 }, (_, i) => new Date((last - i * every) * DAY).toISOString().slice(0, 10));
  const nearest = (e: React.PointerEvent) => {
    if (!list.length) return;
    const px = e.clientX - plot.current!.getBoundingClientRect().left;
    setOn(list.reduce((a, b) => (Math.abs(x(b.day) - px) < Math.abs(x(a.day) - px) ? b : a)).day);
  };
  return (
    <div className="plot control" ref={plot} onPointerMove={nearest} onPointerDown={nearest} onPointerLeave={() => setOn(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Control chart of ${TITLES[c.what]}${unreal ? ", made up" : ""}. ${list.length} days, ${c.alarms.length} alarms.${l ? ` Average ${say(c.what, l.mean)}.` : ""}`}>
        {Array.from({ length: Math.round((high - low) / step) + 1 }, (_, i) => low + i * step).map((v) => (
          <g key={v}>
            <path className="grid" d={`M${box.left} ${y(v)}H${right}`} />
            <text x={box.left - 9} y={y(v) + 5} textAnchor="end">
              {tickText(c.what, v)}
            </text>
          </g>
        ))}
        {list.length > 0 &&
          dates.map((d) => (
            <text key={d} x={x(d)} y={H - 8} textAnchor="middle">
              {dayText("steps", d, true)}
            </text>
          ))}
        {lines.map(([name, v, kind]) => (
          <g key={name}>
            <path className={kind} d={`M${box.left} ${y(v)}H${right}`} />
            {!small && (
              <text x={right + 10} y={y(v) - 2}>
                {name}
                <tspan x={right + 10} dy="17" className="strong">
                  {say(c.what, v).replace(/ (steps|opens?)$/, "")}
                </tspan>
              </text>
            )}
          </g>
        ))}
        <path className="run" d={list.map((s, i) => `${i ? "L" : "M"}${x(s.day)} ${y(s.value)}`).join("")} />
        {picked && <path className="split" d={`M${x(picked.day)} ${box.top - 8}V${H - box.bottom}`} />}
        {list.map((s) => {
          const [cx, cy, big] = [x(s.day), y(s.value), s.day === on ? 2 : 0];
          const r = 9 + big;
          if (alarm(s.day)) return <path key={s.day} className="flag" d={`M${cx} ${cy - r}L${cx + r} ${cy}L${cx} ${cy + r}L${cx - r} ${cy}Z`} />;
          return <circle key={s.day} className={save.causes[`${c.what} ${s.day}`] ? "dot known" : "dot"} cx={cx} cy={cy} r={5 + big} />;
        })}
      </svg>
      {unreal && <p className="unreal">Made up</p>}
      {!list.length && <p className="nothing">The first sample comes tomorrow.</p>}
      {picked && (
        <p className="tip" style={{ left: `${(100 * x(picked.day)) / W}%`, top: `${(100 * y(picked.value)) / H}%` }} data-side={x(picked.day) > W / 2 ? "left" : "right"}>
          <b>{say(c.what, picked.value)}</b> {dayText(c.what, picked.day)}
          {cause ? `. ${cause}` : alarm(picked.day) && l ? `. ${why(alarm(picked.day)!, l)}` : ""}
        </p>
      )}
    </div>
  );
}

function verdict(c: Checked): string {
  const n = c.known;
  if (!c.all.length) return c.what === "opens" ? "No samples yet. Your iPhone has to say when you open Instagram." : "No samples yet.";
  if (n < TRIAL) return `${n} ${n === 1 ? "day" : "days"} so far. The first limits come after ${TRIAL}.`;
  if (!c.limits) return "Every day is the same, so there’s nothing to measure.";
  const usual = `A normal day is ${c.limits.lower === null ? `under ${say(c.what, c.limits.upper)}` : `between ${say(c.what, c.limits.lower)} and ${say(c.what, c.limits.upper)}`}.`;
  return n < LOCKED ? `${usual} These are practice limits, they move until day ${LOCKED}.` : usual;
}
const CPK: [number, string][] = [
  [0, "Your average is on the wrong side of the goal. A factory would call a meeting."],
  [0.34, "Your average sits right on the goal, so many days still miss it. Factories want 1.33. You’re a person, though."],
  [1, "Most days go your way, but not safely. Factories want 1.33."],
  [FACTORY, "Pretty solid. Factories want 1.33, and they have machines."],
  [Infinity, "This is factory level. Bun is scared of you."],
];

export function QcPage({ line: real, first, names }: { line: Line; first: Saved<QcSave>; names: Record<string, string> }) {
  const { value: kept, change, problem } = useSave(QC, readQc, first);
  const { brutal } = useDash();
  const [what, setWhat] = useState<What>("sleep");
  const [unreal, setUnreal] = useState(false);
  const line = unreal ? madeUp(real.today) : real;
  const save = unreal ? readQc(null) : kept;
  const c = check(what, line, save);
  const spec = line.spec[what];
  const notes = Object.entries(kept.causes)
    .map(([key, cause]) => ({ what: key.split(" ")[0] as What, day: key.split(" ")[1], cause }))
    .sort((a, b) => b.day.localeCompare(a.day));
  const young = WHATS.every((w) => check(w, real, kept).known < LOCKED);
  return (
    <>
      {problem && <Problem />}
      <LinePanel line={real} save={kept} change={(e) => void change(e)} names={names} />
      <section className="panel" aria-labelledby="controlH">
        <h2 id="controlH">Control charts</h2>
        <div className="views" role="group" aria-label="What to look at">
          {WHATS.map((w) => (
            <button key={w} type="button" aria-pressed={w === what} onClick={() => setWhat(w)}>
              {TITLES[w]}
            </button>
          ))}
        </div>
        <p className="verdict" aria-live="polite">
          {verdict(c)}
        </p>
        <Chart key={what} c={c} save={save} unreal={unreal} />
        <p className="keys">
          <span data-key="dot">One day</span>
          <span data-key="flag">Alarm</span>
          <span data-key="known">Explained</span>
        </p>
        <dl className="totals">
          <div>
            <dt>Samples for the limits</dt>
            <dd>
              {Math.min(LOCKED, c.known)} of {LOCKED}
            </dd>
          </div>
          {c.limits && (
            <>
              <div>
                <dt>Average</dt>
                <dd>{say(what, c.limits.mean)}</dd>
              </div>
              <div>
                <dt>Upper limit</dt>
                <dd>{say(what, c.limits.upper)}</dd>
              </div>
              <div>
                <dt>Lower limit</dt>
                <dd>{c.limits.lower === null ? "None" : say(what, c.limits.lower)}</dd>
              </div>
            </>
          )}
          {spec !== undefined && c.all.length > 0 && (
            <div>
              <dt>Days with {say(what, spec)} or more</dt>
              <dd>
                {c.all.filter((s) => s.value >= spec).length} of {c.all.length}
              </dd>
            </div>
          )}
          {c.cpk !== null && (
            <div>
              <dt>Capability (Cpk)</dt>
              <dd>{c.cpk.toFixed(2)}</dd>
            </div>
          )}
        </dl>
        {c.cpk !== null && <p className="sub">{brutal ? "Factories want 1.33." : CPK.find(([most]) => c.cpk! < most)![1]}</p>}
        {(young || unreal) && (
          <p className="row">
            <button type="button" className="btn plain" aria-pressed={unreal} onClick={() => setUnreal(!unreal)}>
              {unreal ? "Back to my real days" : "Show me a full one with made-up days"}
            </button>
          </p>
        )}
        {c.all.length > 0 && (
          <details>
            <summary>See it as a table</summary>
            <table>
              <thead>
                <tr>
                  <th scope="col">Day</th>
                  <th scope="col">{TITLES[what]}</th>
                  <th scope="col">Inspection</th>
                </tr>
              </thead>
              <tbody>
                {[...c.all].reverse().map((s) => {
                  const a = c.alarms.find((x) => x.day === s.day);
                  return (
                    <tr key={s.day}>
                      <th scope="row">{dayText(what, s.day)}</th>
                      <td>{say(what, s.value)}</td>
                      <td>{save.causes[`${what} ${s.day}`] ?? (a ? why(a, c.limits!) : c.limits ? "Passed" : "No limits yet")}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </details>
        )}
        {!unreal && c.known >= LOCKED && (
          <details>
            <summary>Make new limits</summary>
            <p className="sub">Do this when something in your life really changed. The old days leave the chart, and the counting starts again today.</p>
            <p className="row">
              <button type="button" className="btn plain" onClick={() => void change(measureAgain(what, real.today))}>
                Start again from today
              </button>
            </p>
          </details>
        )}
      </section>
      {notes.length > 0 && (
        <section className="panel" aria-labelledby="causesH">
          <h2 id="causesH">What happened</h2>
          <ul className="cause-log">
            {notes.map((n) => (
              <li key={`${n.what}${n.day}`}>
                <b>{n.cause}</b>
                <span>
                  {TITLES[n.what]}, {dayText(n.what, n.day).replace("Night", "night")}
                </span>
                <button type="button" className="link" onClick={() => void change(explain(n.what, n.day, ""))} aria-label={`Take back ${n.cause}, ${dayText(n.what, n.day)}`}>
                  Take it back
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="panel" aria-labelledby="rulesH">
        <h2 id="rulesH">When the line stops</h2>
        <ul className="qc-rules">
          <li>One day is outside the limits. They’re three sigmas from your average, and sigma comes from how much one day differs from the next.</li>
          <li>Eight days in a row are on the same side of the average.</li>
          <li>Six days in a row go up, or six go down.</li>
        </ul>
        <p className="sub">Tell what happened, and the line runs again. That day then doesn’t count for the limits. An alarm isn’t bad, it only means the day wasn’t like your others. And a calm chart isn’t always a good one: it can be calmly wrong.</p>
      </section>
    </>
  );
}
