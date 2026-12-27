"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useCold } from "@/components/Brutal";
import { useDash } from "@/components/Dash";
import { Avatar, memberOf, useFace, useMembers } from "@/components/Face";
import { COLORS, nameOf } from "@/lib/chat";
import { clock, DRUMS, isFavorite, RANGES, reaction, type Now, type Range, type Song, type Top } from "@/lib/music";

/* eslint-disable @next/next/no-img-element */
// Asks what's playing, only while you look at the page. A song that ends asks right after it.
function useNow(every: number): Now | null {
  const [now, setNow] = useState<Now | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let gone = false;
    let asking = false;
    const look = async () => {
      clearTimeout(timer);
      if (document.hidden || asking) return;
      asking = true;
      let next: Now;
      try {
        next = await (await fetch("/api/spotify/now")).json();
      } catch {
        next = { is: "no", why: "Can’t reach the dashboard. Check your internet." };
      }
      asking = false;
      if (gone) return;
      setNow(next);
      if (next.is === "off") return;
      const wait = next.is === "wait" ? next.seconds : next.is === "playing" ? Math.max(5, Math.min(every, (next.song.ms - next.at) / 1000 + 2)) : every;
      timer = setTimeout(look, wait * 1000);
    };
    void look();
    const back = () => !document.hidden && void look();
    document.addEventListener("visibilitychange", back);
    return () => {
      gone = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", back);
    };
  }, [every]);
  return now;
}

// Spotify's rules: its logo next to everything that comes from it, and covers stay as they are.
const Logo = () => (
  <svg className="spotify-logo" viewBox="0 0 24 24" role="img" aria-label="Spotify">
    <path fill="#1ed760" d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" />
  </svg>
);

const Dancer = ({ who, n, i }: { who: string; n: number; i: number }) => <li style={{ "--her": COLORS[n % COLORS.length], animationDelay: `${i * -0.31}s` } as CSSProperties}>{useFace(who)}</li>;
function Floor({ now }: { now: Now | null }) {
  const members = useMembers();
  const how = now?.is === "playing" ? (now.song.podcast ? "still" : isFavorite(now.song) ? "wild" : "dance") : now?.is === "ad" ? "dance" : now?.is === "paused" ? "freeze" : "still";
  return (
    <div className="dance-floor" data-how={how} aria-hidden="true">
      <ul>
        {members.map((m, i) => (
          <Dancer key={m.who} {...m} i={i} />
        ))}
      </ul>
    </div>
  );
}

function Playing({ now }: { now: Extract<Now, { song: Song }> }) {
  const { song } = now;
  const [at, setAt] = useState(now.at);
  useEffect(() => {
    setAt(now.at);
    if (now.is !== "playing") return;
    const start = Date.now();
    const t = setInterval(() => setAt(Math.min(song.ms, now.at + Date.now() - start)), 1000);
    return () => clearInterval(t);
  }, [now, song.ms]);
  return (
    <div className="song-now">
      {song.cover && <img src={song.cover} alt="" />}
      <div>
        <p className="song-name">{song.name}</p>
        <p>{song.by.join(", ")}</p>
        {song.ms > 0 && (
          <div className="song-time">
            <span>{clock(at)}</span>
            <i>
              <i style={{ width: `${(100 * at) / song.ms}%` }} />
            </i>
            <span>{clock(song.ms)}</span>
          </div>
        )}
        <p className="song-link">
          <Logo />
          <a href={song.url} target="_blank" rel="noreferrer">
            Open Spotify
          </a>
          {now.is === "paused" && <span>Paused</span>}
        </p>
      </div>
    </div>
  );
}

const say = (now: Now | null) =>
  !now ? "Asking Spotify..." : now.is === "off" ? "Spotify isn’t connected anymore. Connect it again in Settings." : now.is === "wait" ? "Spotify asked for a little break. It tries again by itself." : now.is === "no" ? now.why : now.is === "ad" ? "An ad is playing." : now.is === "quiet" ? "Nothing is playing. Start a song on your phone or computer." : null;

// Small, for the front page.
export function MusicToday({ names }: { names: Record<string, string> }) {
  const cold = useCold();
  const { brutal } = useDash();
  const now = useNow(60);
  const { day } = useDash();
  const members = useMembers();
  const said = now && reaction(now, day);
  const sunday = new Date(`${day}T12:00:00Z`).getUTCDay() === 0;
  if (now?.is === "off") return null;
  return (
    <section className="panel music-today" aria-labelledby="musicH">
      <div className="panel-head">
        <h2 id="musicH">{cold("Now playing")}</h2>
        <Link href="/music">{cold(sunday ? "It’s chart day" : "Dance floor")}</Link>
      </div>
      <div className="panel-body">
      {now && "song" in now ? <Playing now={now} /> : <p className="sub">{say(now)}</p>}
      {said && !brutal && (now.is === "playing" || now.is === "paused") && (
        <p className="music-says">
          <Avatar member={memberOf(members, said.by)} />
          <span>
            <b>{nameOf({ names }, said.by)}</b> {said.text}
          </span>
        </p>
      )}
      </div>
    </section>
  );
}

export function MusicPage({ names }: { names: Record<string, string> }) {
  const now = useNow(30);
  const { day, brutal } = useDash();
  const said = !brutal && now && now.is !== "off" ? reaction(now, day) : null;
  const text = say(now);
  return (
    <>
      <section className="panel dance" aria-labelledby="nowH">
        <h2 id="nowH">{now?.is === "paused" ? (brutal ? "Paused" : "Freeze!") : brutal ? "Now playing" : "The dance floor"}</h2>
        <Floor now={now} />
        {now && "song" in now && <Playing now={now} />}
        <div aria-live="polite">
          {text && <p className="dance-text">{text}</p>}
          {said && (
            <p className="host-says">
              <b>{nameOf({ names }, said.by)}:</b> {said.text}
            </p>
          )}
        </div>
      </section>
      {now?.is !== "off" && <Tops names={names} />}
      <p className="aside">
        The lists are Spotify’s own. The dashboard doesn’t save what you listen to. You can disconnect it in <Link href="/settings#spotify">Settings</Link>.
      </p>
    </>
  );
}

function Tops({ names }: { names: Record<string, string> }) {
  const { brutal } = useDash();
  const [range, setRange] = useState<Range>("short_term");
  const [tops, setTops] = useState<Partial<Record<Range, Top | "no">>>({});
  const [tries, setTries] = useState(0);
  const top = tops[range];
  useEffect(() => {
    if (tops[range]) return;
    let gone = false;
    fetch(`/api/spotify/top?range=${range}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
      .then((t: Top) => Array.isArray(t.songs) && Array.isArray(t.artists) ? t : Promise.reject(new Error()))
      .then((t) => !gone && setTops((all) => ({ ...all, [range]: t })), () => !gone && setTops((all) => ({ ...all, [range]: "no" })));
    return () => {
      gone = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range, tries]);
  const month = tops.short_term;
  return (
    <>
      {!brutal && month && month !== "no" && month.songs.length >= 5 && <Countdown songs={month.songs.slice(0, 5)} names={names} />}
      <section className="panel" aria-labelledby="topH">
        <h2 id="topH">Your top songs</h2>
        <fieldset className="choice">
          <legend className="sr">From how long?</legend>
          {(Object.keys(RANGES) as Range[]).map((r) => (
            <label key={r}>
              <input type="radio" name="range" checked={r === range} onChange={() => setRange(r)} />
              <span>{RANGES[r]}</span>
            </label>
          ))}
        </fieldset>
        {!top ? (
          <p className="sub top-wait">Asking Spotify...</p>
        ) : top === "no" ? (
          <p className="top-wait">
            Spotify didn’t answer.{" "}
            <button
              className="link"
              onClick={() => {
                setTops((all) => ({ ...all, [range]: undefined }));
                setTries(tries + 1);
              }}
            >
              Try again
            </button>
          </p>
        ) : !top.songs.length ? (
          <p className="top-wait">Spotify has no list for you here yet. Listen a bit more.</p>
        ) : (
          <>
            <ol className="top-songs">
              {top.songs.map((s) => (
                <li key={s.id}>
                  {s.cover ? <img src={s.cover} alt="" loading="lazy" /> : <span className="no-cover" />}
                  <a href={s.url} target="_blank" rel="noreferrer">
                    <b>{s.name}</b>
                    <span>{s.by.join(", ")}</span>
                  </a>
                </li>
              ))}
            </ol>
            {top.artists.length > 0 && (
              <>
                <h3 className="top-artists-h">Top artists</h3>
                <ol className="top-artists">
                  {top.artists.map((a) => (
                    <li key={a.id}>
                      <a href={a.url} target="_blank" rel="noreferrer">
                        {a.name}
                      </a>
                    </li>
                  ))}
                </ol>
              </>
            )}
            <p className="from-spotify">
              <span className="logo-chip">
                <Logo />
              </span>
              Lists and covers from Spotify
            </p>
          </>
        )}
      </section>
    </>
  );
}

// The squad's chart show: from number five up to number one.
function Countdown({ songs, names }: { songs: Song[]; names: Record<string, string> }) {
  const { day } = useDash();
  const [place, setPlace] = useState(0); // 0 is closed, then 5 down to 1
  const box = useRef<HTMLDivElement>(null);
  const sunday = new Date(`${day}T12:00:00Z`).getUTCDay() === 0;
  const members = useMembers();
  const song = place ? songs[place - 1] : null;
  const [by, line] = DRUMS[Math.max(0, place - 1)];
  const go = (n: number) => {
    setPlace(n);
    requestAnimationFrame(() => box.current?.focus());
  };
  return (
    <section className="panel chart-show" aria-labelledby="chartH">
      <h2 id="chartH">{sunday ? "It’s chart day!" : "The chart show"}</h2>
      {!song ? (
        <>
          <p>The squad counts down your top five from the last 4 weeks. {sunday ? "It’s Sunday, so this is the real show." : "The big show is on Sunday, but they never say no to a rehearsal."}</p>
          <div className="row">
            <button className="btn" onClick={() => go(5)}>
              Start the countdown
            </button>
          </div>
        </>
      ) : (
        <div ref={box} tabIndex={-1} className="chart-place" key={place}>
          <p className="chart-number">{place}</p>
          <div>
            <p className="music-says">
              <Avatar member={memberOf(members, by)} />
              <span>
                <b>{nameOf({ names }, by)}</b> {line}
              </span>
            </p>
            <div className="song-now">
              {song.cover && <img src={song.cover} alt="" />}
              <div>
                <p className="song-name">{song.name}</p>
                <p>{song.by.join(", ")}</p>
                <p className="song-link">
                  <Logo />
                  <a href={song.url} target="_blank" rel="noreferrer">
                    Open Spotify
                  </a>
                </p>
              </div>
            </div>
            <div className="row">
              <button className="btn" onClick={() => go(place > 1 ? place - 1 : 0)}>
                {place > 1 ? `Show number ${place - 1}` : "End the show"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
