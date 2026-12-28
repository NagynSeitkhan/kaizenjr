"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useCold } from "@/components/Brutal";
import { useDash } from "@/components/Dash";
import { Asks, Avatar, memberOf, useMembers } from "@/components/Face";
import { World } from "@/components/World";
import { nameOf } from "@/lib/chat";
import { ago, headline, newsroom, placeWords, teaser, topStory, type Quake, type Quakes } from "@/lib/quakes";
import { askOnce } from "@/lib/useAsk";
import { onWorld } from "@/lib/world";

type Names = Record<string, string>;
const useQuakes = askOnce<Quakes>("/api/quakes", "dash-quakes", 10 * 60_000);
const many = (n: number) => `${n} ${n === 1 ? "earthquake" : "earthquakes"}`;
function useMinute() {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const look = () => setNow(Date.now());
    look();
    const t = setInterval(look, 60_000);
    return () => clearInterval(t);
  }, []);
  return now;
}
const Failed = () => <p className="nothing">The news didn’t load. It’ll try again in a few minutes.</p>;
const QUIET = "Nothing of 4.5 or more in the last day. The newsroom is playing cards.";

// Small, for the front page.
export function QuakesToday({ names }: { names: Names }) {
  const cold = useCold();
  const { brutal } = useDash();
  const members = useMembers();
  const answer = useQuakes();
  const now = useMinute();
  const q = answer.state === "here" ? topStory(answer.value.day) : null;
  const say = q && teaser(q, (n) => nameOf({ names }, n));
  const who = say && memberOf(members, say.by);
  return (
    <section className="panel desk-today" aria-labelledby="deskH">
      <div className="panel-head">
        <h2 id="deskH">{cold("Earthquake desk")}</h2>
        <Link href="/quakes">All the news</Link>
      </div>
      <div className="panel-body">
        {answer.state === "asking" || !now ? (
          <p className="sub">Calling the studio…</p>
        ) : answer.state === "none" ? (
          <Failed />
        ) : !q ? (
          <p>{brutal ? "Nothing of 4.5 or more in the last day." : QUIET}</p>
        ) : (
          <>
            <p className="verdict">{headline(q)}</p>
            <p className="sub">
              {ago(q.at, now)}, {q.deep} km deep
            </p>
            {say && who && !brutal && (
              <Asks who={who.who}>
                <b>{nameOf({ names }, who.n)}:</b> {say.text}
              </Asks>
            )}
          </>
        )}
      </div>
    </section>
  );
}

export function QuakesPage({ names }: { names: Names }) {
  const { brutal } = useDash();
  const members = useMembers();
  const answer = useQuakes();
  const now = useMinute();
  const [chosen, choose] = useState<string | null>(null);
  if (answer.state !== "here" || !now)
    return (
      <section className="panel" aria-labelledby="studioH">
        <h2 id="studioH">{brutal ? "Latest" : "On air"}</h2>
        {answer.state === "none" ? <Failed /> : <p className="sub">Calling the studio…</p>}
      </section>
    );
  const { day, week, strongest, near } = answer.value;
  const top = topStory(day);
  const q = day.find((x) => x.id === chosen) ?? [...near, ...(strongest ? [strongest] : [])].find((x) => x.id === chosen) ?? top;
  // The one on top first, then the others from new to old.
  const order = top ? [top, ...day.filter((x) => x !== top)] : [];
  const at = q ? order.indexOf(q) : -1;
  const spot = q && onWorld(q.lat, q.lon);
  const pick = (id: string) => {
    choose(id);
    document.getElementById("studioH")?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  const row = (x: Quake) => (
    <li key={x.id}>
      <button onClick={() => pick(x.id)} aria-pressed={x === q}>
        <b data-strong={x.mag >= 6 || undefined}>{x.mag.toFixed(1)}</b>
        <span>
          {placeWords(x.place)}
          <span className="sub">{ago(x.at, now)}</span>
        </span>
      </button>
    </li>
  );
  return (
    <>
      <section className="panel studio" aria-labelledby="studioH">
        <h2 id="studioH">{brutal ? "Latest" : "On air"}</h2>
        <div className="screen">
          <World label={`A map of the world with ${many(day.length)} from the last day`}>
            {[...day].reverse().map((x) => {
              const p = onWorld(x.lat, x.lon);
              return <circle key={x.id} className="quake" cx={p.x} cy={p.y} r={(1 + Math.max(0, x.mag - 4.5) * 1.1).toFixed(2)} onClick={() => choose(x.id)} />;
            })}
            {spot && q && (
              <g key={q.id} className="quake-now">
                <circle cx={spot.x} cy={spot.y} r="2" />
                <circle className="quake-ring" cx={spot.x} cy={spot.y} r="5" />
              </g>
            )}
          </World>
          <div className="lower-third" aria-live="polite">
            <b>{q?.grave ? "Serious news" : brutal ? "Report" : "Breaking news, sort of"}</b>
            <p>{q ? headline(q) : brutal ? "Nothing of 4.5 or more in the last day." : QUIET}</p>
          </div>
        </div>
        {q && (
          <>
            <p className="sub quake-facts">
              {ago(q.at, now)}, {q.deep} km deep. <a href={q.link}>The official page</a>
            </p>
            {!brutal && (
              <ul className="anchors" key={q.id}>
                {newsroom(q, (n) => nameOf({ names }, n)).map((l, i) => {
                  const m = memberOf(members, l.by);
                  return (
                    m && (
                      <li key={i} style={{ animationDelay: `${i * 0.5}s` }}>
                        <Avatar member={m} />
                        <p>
                          <b>{nameOf({ names }, m.n)}</b>
                          {l.text}
                        </p>
                      </li>
                    )
                  );
                })}
              </ul>
            )}
            {order.length > 1 && (
              <p className="row">
                <button className="btn" onClick={() => choose(order[(at + 1) % order.length].id)}>
                  Next story
                </button>
              </p>
            )}
          </>
        )}
      </section>

      <section className="panel" aria-labelledby="dayNewsH">
        <h2 id="dayNewsH">The last 24 hours</h2>
        <p className="sub">
          {many(day.length)} of 4.5 or more, and {week} in 7 days.
        </p>
        {day.length > 0 && <ol className="quake-list">{day.map(row)}</ol>}
        {strongest && !day.includes(strongest) && (
          <>
            <h3>Strongest of the week</h3>
            <ol className="quake-list">{row(strongest)}</ol>
          </>
        )}
      </section>

      <section className="panel" aria-labelledby="nearH">
        <h2 id="nearH">Not far from Kazakhstan</h2>
        {near.length ? <ol className="quake-list">{near.map(row)}</ol> : <p>None of 4.5 or more in the last 7 days.</p>}
        <p className="sub">
          This page is only for fun and can be late or wrong. It doesn’t warn anybody. If the ground really shakes, follow the official alerts and call 112 if you need help. The data comes from the <a href="https://earthquake.usgs.gov/">U.S. Geological Survey</a>.
        </p>
      </section>
    </>
  );
}
