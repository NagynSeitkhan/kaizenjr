"use client";

import { useEffect, useState, useSyncExternalStore, type CSSProperties } from "react";
import Link from "next/link";
import { useCold } from "@/components/Brutal";
import { useDash } from "@/components/Dash";
import { Asks, memberOf, useMembers } from "@/components/Face";
import { Pixels, Sprite } from "@/components/Sprite";
import { World } from "@/components/World";
import { nameOf } from "@/lib/chat";
import { bunExplains, type Photo } from "@/lib/photo";
import { POSTER } from "@/lib/room";
import { store } from "@/lib/stage";
import { ASTANA, calendarLink, cloudWords, flyingNow, highWords, inSky, kmBetween, minutesOf, nextSeen, overEarth, placeAt, practice, stationLine, wayOf, type Pass, type Space } from "@/lib/station";
import { askOnce } from "@/lib/useAsk";
import { onWorld } from "@/lib/world";

interface Sky {
  space: Space | null;
  photo: Pick<Photo, "day" | "title" | "poster"> | null;
}
const useSky = askOnce<Sky>("/api/space", "dash-space", 3 * 3_600_000);

const inAstana = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Almaty", ...o });
const TIME = inAstana({ hour: "numeric", minute: "2-digit" });
const LONG = inAstana({ weekday: "long", month: "long", day: "numeric" });
const DATE = inAstana({ month: "long", day: "numeric" });
const KEY = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Almaty" });
const clock = (ms: number) => TIME.format(ms).replace(/\s/g, " ");
function dayWords(ms: number, now: number) {
  const day = KEY.format(ms);
  return day === KEY.format(now) ? "Today" : day === KEY.format(now + 864e5) ? "Tomorrow" : LONG.format(ms);
}

// Goes on by itself: every second while it's needed, or else every 20 seconds.
function useNow(quick: (now: number) => boolean) {
  const [now, setNow] = useState(0); // unknown in the first drawing, like on the server
  const fast = !!now && quick(now);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = setInterval(tick, fast ? 1000 : 20_000);
    document.addEventListener("visibilitychange", tick);
    const off = practiceStore.subscribe(tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
      off();
    };
  }, [fast]);
  return now;
}

/* ---------- In the header ---------- */
const practiceStore = store<Pass | null>(null);
interface Over {
  x: number;
  y: number;
  lit: boolean;
}
export function useFlight(): { over: Over | null; line: string | null } {
  const sky = useSky();
  const space = sky.state === "here" ? sky.value.space : null;
  const trial = useSyncExternalStore(practiceStore.subscribe, practiceStore.get, practiceStore.server);
  const soon = (now: number) => (!!trial && trial.end > now) || !!space?.passes.some((p) => p.start - 25_000 < now && p.end > now);
  const now = useNow(soon);
  if (!now) return { over: null, line: null };
  const testing = trial && trial.end > now ? trial : null;
  const pass = testing ?? flyingNow(space, now);
  const at = pass && placeAt(pass, now);
  return {
    over: at ? { ...inSky(at.az, at.el), lit: at.lit } : null,
    line: testing ? "Practice flight! The real one is a very bright dot that doesn’t blink." : stationLine(space, now, clock),
  };
}
export function Flight({ over }: { over: Over | null }) {
  const { brutal } = useDash();
  if (!over) return null;
  return (
    <div className="flight" data-dim={over.lit ? undefined : ""} style={{ "--fx": `${over.x.toFixed(2)}%`, "--fy": `${over.y.toFixed(2)}%` } as CSSProperties} aria-hidden="true">
      {brutal ? <b>Station</b> : <Sprite art="station" />}
    </div>
  );
}

/* ---------- On the front page ---------- */
const posterOf = (cells: string) => {
  const paths = new Map<string, string>();
  for (let i = 0; i < POSTER.w * POSTER.h; i++) {
    const c = `#${cells.slice(i * 6, i * 6 + 6)}`;
    paths.set(c, `${paths.get(c) ?? ""}M${i % POSTER.w} ${Math.floor(i / POSTER.w)}h1v1h-1z`);
  }
  return { w: POSTER.w, h: POSTER.h, paths: [...paths].map(([color, d]) => ({ color, d })) };
};
const Failed = ({ what }: { what: string }) => <p className="nothing">{what} didn’t load. It’ll try again in a few minutes.</p>;

function When({ pass, now }: { pass: Pass; now: number }) {
  const seen = pass.seen!;
  const on = now >= seen.from;
  return (
    <>
      <p className="verdict">{on ? `Right now! Look ${wayOf(placeAt(pass, now)?.az ?? seen.end)}` : `${dayWords(seen.from, now)} at ${clock(seen.from)}, look ${wayOf(seen.start)}`}</p>
      <p className="sub">
        You can see the space station for {minutesOf(seen) === 1 ? "a minute" : `${minutesOf(seen)} minutes`}, {highWords(seen.high)}. {cloudWords(pass.clouds)}
      </p>
    </>
  );
}
const nextOver = (s: Space, now: number) => s.passes.find((p) => p.start > now);
function None({ space }: { space: Space }) {
  return (
    <p className="verdict">
      Nothing to see in the next few days.
      {space.evening && <span className="sub"> Good evening flights start around {DATE.format(space.evening)}.</span>}
    </p>
  );
}

export function SpaceToday() {
  const cold = useCold();
  const sky = useSky();
  const now = useNow(() => false);
  const { space, photo } = sky.state === "here" ? sky.value : { space: null, photo: null };
  const next = nextSeen(space, now);
  const over = space && nextOver(space, now);
  return (
    <section className="panel space-today" aria-labelledby="spaceH">
      <div className="panel-head">
        <h2 id="spaceH">{cold("Space")}</h2>
        <Link href="/space">See more</Link>
      </div>
      <div className="panel-body">
        {!now || sky.state === "asking" ? (
          <p className="sub">Looking up…</p>
        ) : (
          <>
            {space ? next ? <When pass={next} now={now} /> : <None space={space} /> : <Failed what="The space station" />}
            {over && over !== next && (
              <p className="sub">
                It also flies over {dayWords(over.start, now).replace(/^To/, "to")} at {clock(over.start)}, {over.seen ? "low" : "but you can’t see that one"}.
              </p>
            )}
            {photo && (
              <Link className="photo-line" href="/space#photoH">
                {photo.poster && <Pixels picture={posterOf(photo.poster)} />}
                <span>{photo.title}</span>
              </Link>
            )}
          </>
        )}
      </div>
    </section>
  );
}

/* ---------- The page ---------- */
// The way it goes, as if you look out of the window.
function View({ pass }: { pass: Pass }) {
  const seen = pass.seen!;
  const turn = (a: number, b: number) => ((a - b + 540) % 360) - 180;
  const span = turn(seen.end, seen.start);
  const middle = seen.start + span / 2;
  const wide = Math.max(100, Math.abs(span) + 50);
  const x = (az: number) => 200 + (turn(az, middle) / wide) * 400;
  const y = (el: number) => 168 - (Math.min(90, el) / 90) * 150;
  const way = pass.points.filter(([s, , , lit]) => lit && pass.start + s * 1000 >= seen.from && pass.start + s * 1000 <= seen.to);
  const d = way.map(([, az, el], i) => `${i ? "L" : "M"}${x(az).toFixed(1)} ${y(el).toFixed(1)}`).join("");
  const [a, b] = [way[0], way[way.length - 1]];
  const ticks = Array.from({ length: 8 }, (_, i) => i * 45).filter((az) => Math.abs(turn(az, middle)) < wide / 2 - 8);
  return (
    <svg className="outlook" viewBox="0 0 400 200" role="img" aria-label={`It goes from the ${wayOf(seen.start)} to the ${wayOf(seen.end)}, up to ${seen.high} degrees high.`}>
      <path className="outlook-sky" d="M0 0H400V168H0Z" />
      <path className="outlook-stars" d={Array.from({ length: 34 }, (_, i) => `M${(i * 97) % 396} ${(i * 53) % 150}h2v2h-2z`).join("")} />
      <path className="outlook-houses" d="M0 168V150H34V138H70V156H104V146H132V158H176V142H206V154H250V148H286V160H318V140H352V152H400V168Z" />
      <path className="outlook-way" d={d} />
      <circle className="outlook-dot" cx={x(a[1])} cy={y(a[2])} r="5" />
      <path className="outlook-dot" d={`M${x(b[1])} ${y(b[2]) - 7}l2 5 5 2-5 2-2 5-2-5-5-2 5-2z`} />
      <text x={x(a[1])} y={y(a[2]) - 12} textAnchor="middle">
        {clock(seen.from)}
      </text>
      {ticks.map((az) => (
        <text key={az} className="outlook-side" x={x(az)} y="189" textAnchor="middle">
          {wayOf(az)}
        </text>
      ))}
    </svg>
  );
}

function trackPath(track: Space["track"], from: number, to: number) {
  let d = "";
  let last: number | null = null;
  for (const [ms, lat, lon] of track) {
    if (ms < from || ms > to) continue;
    const p = onWorld(lat, lon);
    d += `${last === null || Math.abs(p.x - last) > 90 ? "M" : "L"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    last = p.x;
  }
  return d;
}

export function SpacePage() {
  const { brutal, night } = useDash();
  const sky = useSky();
  const now = useNow(() => true);
  const space = sky.state === "here" ? sky.value.space : null;
  const list = space?.passes.filter((p) => p.seen && p.seen.to > now) ?? [];
  const here = space && overEarth(space.track, now);
  const over = space && nextOver(space, now);
  const spot = here && onWorld(here.lat, here.lon);
  const home = onWorld(ASTANA.lat, ASTANA.lon);
  const waiting = !now || sky.state === "asking";
  return (
    <>
      <section className="panel" aria-labelledby="windowH">
        <h2 id="windowH">{brutal ? "Next sighting" : "Go to the window"}</h2>
        {waiting ? (
          <p className="sub">Looking up…</p>
        ) : !space ? (
          <Failed what="The space station" />
        ) : (
          <>
            {list[0] ? (
              <div className="first-look">
                <div>
                  <When pass={list[0]} now={now} />
                  <p className="row">
                    <a className="btn plain" href={calendarLink(list[0], clock)} target="_blank" rel="noopener noreferrer">
                      Put it in my calendar
                    </a>
                  </p>
                </div>
                <View pass={list[0]} />
              </div>
            ) : (
              <None space={space} />
            )}
            {list.length > 1 && (
              <ul className="passes">
                {list.slice(1).map((p) => (
                  <li key={p.start}>
                    <b>
                      {dayWords(p.seen!.from, now)}, {clock(p.seen!.from)}
                    </b>
                    <span className="sub">
                      Look {wayOf(p.seen!.start)}, {highWords(p.seen!.high)}. {cloudWords(p.clouds)}
                    </span>
                    <a href={calendarLink(p, clock)} target="_blank" rel="noopener noreferrer" aria-label={`Add ${dayWords(p.seen!.from, now)}, ${clock(p.seen!.from)} to my calendar`}>
                      Add to calendar
                    </a>
                  </li>
                ))}
              </ul>
            )}
            {list.length > 0 && space.evening && <p className="sub">These are all early or low. Good evening flights start around {DATE.format(space.evening)}.</p>}
            <p className="sub">It’s a bright dot that moves and doesn’t blink. You can only see it when it’s dark here and the sun still shines up there, so most flights are invisible.</p>
            <p className="row">
              <button
                className="btn"
                onClick={() => {
                  practiceStore.set(practice(Date.now()));
                  window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
                }}
              >
                Show me a practice flight
              </button>
            </p>
          </>
        )}
      </section>

      {!waiting && space && (
        <section className="panel" aria-labelledby="whereH">
          <h2 id="whereH">Where it is now</h2>
          {here && spot ? (
            <>
              <p className="verdict">{Math.round(kmBetween(here.lat, here.lon, ASTANA.lat, ASTANA.lon)).toLocaleString("en-US")} km from Astana</p>
              <p className="sub">
                It goes around the Earth in about 93 minutes.{over && ` Over us again ${dayWords(over.start, now).replace(/^To/, "to")} at ${clock(over.start)}.`}
              </p>
              <World label="A map of the world with the space station and Astana">
                <path className="orbit-way" d={trackPath(space.track, now - 60_000, now + 95 * 60_000)} />
                <path className="earth-home" d={`M${home.x} ${home.y - 2.4}l2.4 2.4-2.4 2.4-2.4-2.4z`} />
                <circle className="orbit-here" cx={spot.x} cy={spot.y} r="2.6" />
              </World>
              <p className="keys">
                <span data-key="here">The space station</span>
                <span data-key="home">Astana</span>
                <span data-key="way">Its next 95 minutes</span>
              </p>
            </>
          ) : (
            <Failed what="The map" />
          )}
          <p className="sub">
            {night ? "" : "It’s light outside, so it can fly over your head and you won’t see it. "}The orbit comes from <a href="https://celestrak.org/">CelesTrak</a>, the clouds from <a href="https://open-meteo.com/">Open-Meteo</a>.
          </p>
        </section>
      )}
    </>
  );
}

// NASA's photo of today. Bun goes first.
export function PhotoPanel({ photo, names }: { photo: Photo | null; names: Record<string, string> }) {
  const { brutal } = useDash();
  const bun = memberOf(useMembers(), 5);
  const words = photo && bunExplains(photo);
  return (
    <section className="panel" aria-labelledby="photoH">
      <h2 id="photoH">{photo ? photo.title : "Space photo of the day"}</h2>
      {!photo ? (
        <Failed what="NASA’s photo" />
      ) : (
        <>
          <p className="sub">
            NASA’s photo of {new Date(`${photo.day}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric" })}.{photo.image ? " It also hangs in the " : " Today it’s a video, so you can watch it on "}
            {photo.image ? <Link href="/room">pixel room</Link> : <a href={photo.link}>NASA’s page</a>}.
          </p>
          {photo.image && (
            <a className="space-photo" href={photo.link} target="_blank" rel="noopener noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.image} alt={photo.title} loading="lazy" referrerPolicy="no-referrer" />
            </a>
          )}
          {words && bun && !brutal && (
            <>
              <h3>{nameOf({ names }, bun.n)} explains it</h3>
              <Asks who={bun.who}>{words}</Asks>
              <p className="sub">That was wrong. Here’s NASA:</p>
            </>
          )}
          <p className="nasa-words">{photo.text}</p>
          <p className="sub">
            {photo.credit && `Photo: ${photo.credit}. `}Words: <a href={photo.link}>NASA’s Astronomy Picture of the Day</a>.
          </p>
        </>
      )}
    </section>
  );
}
