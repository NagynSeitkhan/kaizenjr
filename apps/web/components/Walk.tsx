"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import Link from "next/link";
import { useCold } from "@/components/Brutal";
import { useDash } from "@/components/Dash";
import { Avatar, memberOf, useBias, useFace, useMembers, type Member } from "@/components/Face";
import { Pixels } from "@/components/Sprite";
import { toNumber } from "@/lib/amounts";
import { nameOf } from "@/lib/chat";
import { toast } from "@/lib/stage";
import { useSave, type Saved } from "@/lib/useSave";
import { FAR, GOALS, isSteps, journey, kmOf, mood, moveDay, readWalk, ROUTE, saw, setGoal, STEPS, WALKERS, WHOLE, wroteSteps, type Stop, type Walk } from "@/lib/walk";
import { CARDS, GROUND, H, MAP, onMap, ROADSIDE, W } from "@/lib/walk-art";

const num = (n: number) => Math.round(n).toLocaleString("en-US");
const many = (n: number, one: string) => `${num(n)} ${one}${n === 1 ? "" : "s"}`;
const shortDay = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric" });
// The hour in Astana. Only known in the browser, so the first drawing is the same as the server's.
function useHour() {
  const [hour, setHour] = useState(12);
  useEffect(() => {
    const look = () => setHour(new Date(Date.now() + 5 * 36e5).getUTCHours());
    look();
    const t = setInterval(look, 60_000);
    return () => clearInterval(t);
  }, []);
  return hour;
}

// Small, for the front page.
export function WalkToday({ first }: { first: Saved<Walk> }) {
  const cold = useCold();
  const { day } = useDash();
  const w = first.value;
  if (!Object.keys(w.days).length) return null;
  const j = journey(w, day);
  const mail = j.reached.find((s) => s.id !== "astana" && !w.seen.includes(s.id));
  return (
    <section className="panel walk-today" aria-labelledby="walkH">
      <div className="panel-head">
        <h2 id="walkH">{cold("Walk to Seoul")}</h2>
        <Link href="/walk">See the road</Link>
      </div>
      <div className="panel-body">
      <div className="bar">
        <i style={{ width: `${Math.min(100, (100 * j.today) / w.goal)}%` }} />
      </div>
      <p className="sub">
        {num(j.today)} of {num(w.goal)} steps today
      </p>
      <p>{mail ? <Link href="/walk">You reached {mail.name}! There’s a postcard for you.</Link> : j.next ? `${num(Math.ceil(j.left))} km to ${j.next.name}.` : "You’re in Seoul."}</p>
      </div>
    </section>
  );
}

export function WalkPage({ first, names, phone }: { first: Saved<Walk>; names: Record<string, string>; phone: boolean }) {
  const { value: w, change, problem } = useSave(STEPS, readWalk, first);
  const { day, brutal } = useDash();
  const hour = useHour();
  const members = useMembers();
  const j = journey(w, day);
  const said = mood(j.today / w.goal, hour, day);
  const mail = j.reached.find((s) => s.id !== "astana" && !w.seen.includes(s.id));
  const name = (n: number) => (brutal ? `Unit 0${n}` : nameOf({ names }, n));
  return (
    <>
      {problem && (
        <p className="problem" role="alert">
          That didn’t save. Check your internet and try again.
        </p>
      )}
      {mail && (
        <section className="panel arrived" aria-labelledby="mailH">
          <h2 id="mailH">You reached {mail.name}!</h2>
          <Card stop={mail} from={name(mail.by)} />
          <div className="row">
            <button className="btn" onClick={() => void change(saw(mail.id))}>
              Put it in the album
            </button>
          </div>
        </section>
      )}
      <section className="panel road-view" aria-labelledby="todayWalkH">
        <h2 id="todayWalkH">{j.next ? `${j.last.name} to ${j.next.name}` : "You’re in Seoul!"}</h2>
        <View land={j.last.land} lazy={said.lazy || j.today === 0} members={members} />
        {!brutal && (
          <p className="host-says">
            <b>{name(memberOf(members, said.by)?.n ?? said.by)}:</b> {said.text}
          </p>
        )}
        <div className="bar" role="img" aria-label={`${num(j.today)} of ${num(w.goal)} steps today`}>
          <i style={{ width: `${Math.min(100, (100 * j.today) / w.goal)}%` }} />
        </div>
        <p className="walk-now">
          <b>{num(j.today)}</b> of {num(w.goal)} steps today
          {j.today > 0 && `, that’s ${(kmOf(j.today) * WALKERS).toFixed(1)} km for ${brutal ? "six units" : "the squad"}`}
        </p>
        {j.next && (
          <p>
            {num(Math.ceil(j.left))} km to {j.next.name}, {j.average ? "at your usual pace" : `with ${num(w.goal)} steps a day`} {many(j.daysToNext, "day")}.
            {j.streak > 1 && ` You reached your goal ${j.streak} days in a row!`}
          </p>
        )}
        <Pick goal={w.goal} set={(goal) => void change(setGoal(goal))} />
      </section>

      <section className="panel" aria-labelledby="mapH">
        <h2 id="mapH">The road</h2>
        <RoadMap j={j} />
        <p>
          {num(j.at)} of {num(WHOLE)} km. {j.next ? `Seoul is about ${many(j.daysToSeoul, "day")} away.` : "The whole road is yours."}
        </p>
        <p className="sub">There are six of them, so every step of yours counts six times. One step is 70 cm here, and the road goes in straight lines.</p>
      </section>

      <Days walk={w} day={day} average={j.average} best={j.best} />

      <section className="panel" aria-labelledby="albumH">
        <h2 id="albumH">Postcards</h2>
        <ul className="cards-album">
          {ROUTE.map((s, i) => {
            const got = j.reached.includes(s);
            return <li key={s.id}>{got && s !== mail ? <Card stop={s} from={name(s.by)} /> : <div className="no-card"><b>{s.name}</b><span>{num(FAR[i])} km from Astana</span></div>}</li>;
          })}
        </ul>
      </section>

      <ByHand day={day} change={change} />
      {!phone && (
        <p className="aside">
          Your iPhone can send the steps by itself. <Link href="/settings#phone">Set it up in Settings</Link>.
        </p>
      )}
    </>
  );
}

function Pick({ goal, set }: { goal: number; set: (n: number) => void }) {
  return (
    <fieldset className="choice">
      <legend>Goal for a day</legend>
      {GOALS.map((g) => (
        <label key={g}>
          <input type="radio" name="goal" checked={g === goal} onChange={() => set(g)} />
          <span>{num(g)}</span>
        </label>
      ))}
    </fieldset>
  );
}

function View({ land, lazy, members }: { land: Stop["land"]; lazy: boolean; members: Member[] }) {
  const [sky, ground] = GROUND[land];
  const things = [0, 1, 0, 2, 1, 0, 1, 2].map((i) => ROADSIDE[land][i]);
  return (
    <div className="walk-view" data-lazy={lazy || undefined} style={{ "--sky2": sky, "--ground2": ground } as CSSProperties} aria-hidden="true">
      <div className="passing">
        {[...things, ...things].map((t, i) => (
          <span key={i} style={{ width: t.w * 4 }}>
            <Pixels picture={t} />
          </span>
        ))}
      </div>
      <ul className="walkers">
        {members.map((m, i) => (
          <Walker key={m.who} who={m.who} i={i} />
        ))}
      </ul>
    </div>
  );
}
const Walker = ({ who, i }: { who: string; i: number }) => <li style={{ animationDelay: `${i * -0.13}s` }}>{useFace(who)}</li>;

// Next to the city, where the line and the squad don't cover it.
const LABELS: Record<string, "above" | "below" | "right"> = { astana: "right", karaganda: "right", balkhash: "right", almaty: "below", urumqi: "above", dunhuang: "above", xian: "below", beijing: "above", seoul: "below" };
function RoadMap({ j }: { j: ReturnType<typeof journey> }) {
  const box = useRef<HTMLDivElement>(null);
  const bias = useBias();
  const spot = onMap(j.spot);
  useEffect(() => {
    const el = box.current;
    if (el) el.scrollLeft = (spot.x / W) * el.scrollWidth - el.clientWidth / 2;
  }, [spot.x]);
  const points = (list: { x: number; y: number }[]) => list.map((p) => `${p.x},${p.y}`).join(" ");
  return (
    <div className="map" ref={box} tabIndex={0} role="group" aria-label={`Map from Astana to Seoul. The squad is ${j.next ? `between ${j.last.name} and ${j.next.name}` : "in Seoul"}.`}>
      <div className="map-in">
        <svg viewBox={`0 0 ${W} ${H * 1.3}`} aria-hidden="true">
          <g transform="scale(1 1.3)" shapeRendering="crispEdges">
            {MAP.map(({ color, d }) => (
              <path key={color} fill={color} d={d} />
            ))}
          </g>
          <polyline points={points(ROUTE.map((r) => onMap(r.at)).map((p) => ({ x: p.x, y: p.y * 1.3 })))} fill="none" stroke="#22124d" strokeWidth=".34" strokeDasharray=".7 .6" />
          <polyline points={points([...j.reached.map((r) => onMap(r.at)), spot].map((p) => ({ x: p.x, y: p.y * 1.3 })))} fill="none" stroke="#e0246f" strokeWidth=".62" strokeLinejoin="round" />
          {ROUTE.map((r) => {
            const p = onMap(r.at);
            const got = j.reached.includes(r);
            return (
              <g key={r.id} transform={`translate(${p.x} ${p.y * 1.3})`}>
                <title>{r.name}</title>
                <rect x="-.55" y="-.55" width="1.1" height="1.1" fill={got ? "#e0246f" : "#fff"} stroke="#22124d" strokeWidth=".25" />
                {LABELS[r.id] && (
                  <text y={{ above: -1.2, below: 2.4, right: 0.6 }[LABELS[r.id]]} textAnchor={p.x > 55 ? "end" : LABELS[r.id] === "right" ? "start" : "middle"} dx={p.x > 55 ? 2 : LABELS[r.id] === "right" ? 1.4 : 0}>
                    {r.name}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
        <span className="here" style={{ left: `${(100 * spot.x) / W}%`, top: `${(100 * spot.y) / H}%` }}>
          <Avatar member={bias} />
        </span>
      </div>
    </div>
  );
}

function Card({ stop, from }: { stop: Stop; from: string }) {
  return (
    <figure className="road-card">
      <Pixels picture={CARDS[stop.id]} />
      <figcaption>
        <b>{stop.name}</b>
        <span>{stop.text}</span>
        <i>{from}</i>
      </figcaption>
    </figure>
  );
}

function Days({ walk, day, average, best }: { walk: Walk; day: string; average: number | null; best: [string, number] | null }) {
  const days = Array.from({ length: 14 }, (_, i) => moveDay(day, i - 13));
  if (!best) return null;
  const top = Math.max(walk.goal * 1.2, ...days.map((d) => walk.days[d] ?? 0));
  return (
    <section className="panel" aria-labelledby="daysH">
      <h2 id="daysH">Last 14 days</h2>
      <p className="sub">
        {average ? `${num(average)} steps on your usual day. ` : ""}Your best was {num(best[1])} on {shortDay(best[0])}.
      </p>
      <ol className="step-days" style={{ "--goal": `${(130 * walk.goal) / top}px` } as CSSProperties}>
        {days.map((d) => {
          const n = walk.days[d];
          return (
            <li key={d} title={`${shortDay(d)}: ${n === undefined ? "no number" : `${num(n)} steps`}`}>
              <span className="sr">{`${shortDay(d)}: ${n === undefined ? "no number" : `${num(n)} steps`}`}</span>
              <i data-full={(n ?? 0) >= walk.goal || undefined} style={{ height: n ? Math.max(4, (130 * n) / top) : 0 }} />
              <span aria-hidden="true">{new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "narrow" })}</span>
            </li>
          );
        })}
      </ol>
      <p className="sub">The line is your goal of {num(walk.goal)}.</p>
    </section>
  );
}

function ByHand({ day, change }: { day: string; change: (edit: (w: Walk) => Walk) => Promise<boolean> }) {
  const [text, setText] = useState("");
  const [date, setDate] = useState(day);
  const [wrong, setWrong] = useState("");
  const save = (e: FormEvent) => {
    e.preventDefault();
    const n = toNumber(text);
    if (n === null || !isSteps(n)) return setWrong("Write a number, like 6500.");
    if (!date || date > day) return setWrong("Pick today or a day before.");
    setText("");
    void change(wroteSteps(date, n)).then((ok) => ok && toast(`${num(n)} steps saved.`));
  };
  return (
    <section className="panel" aria-labelledby="handH">
      <h2 id="handH">Write steps yourself</h2>
      <p>You see the number in the Health app. This replaces what was saved for that day.</p>
      <form className="line-form" onSubmit={save}>
        <label>
          Steps
          <input className="field" inputMode="numeric" value={text} onChange={(e) => (setText(e.target.value), setWrong(""))} aria-describedby={wrong ? "handWrong" : undefined} />
        </label>
        <label>
          Day
          <input className="field" type="date" max={day} value={date} onChange={(e) => (setDate(e.target.value), setWrong(""))} />
        </label>
        <button className="btn" disabled={!text.trim()}>
          Save
        </button>
      </form>
      {wrong && (
        <p id="handWrong" className="not-yet" role="alert">
          {wrong}
        </p>
      )}
    </section>
  );
}
