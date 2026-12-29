"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Station } from "@/lib/dial";
import { CatchSong } from "@/components/Sounds";
import { toast } from "@/lib/stage";
import { addSong, dropSong, onSpotify, readSongs, SONGS } from "@/lib/songs";
import { useSave } from "@/lib/useSave";
import { inEdge, keepSpot, lastSpot, onCaught, playable, playLive, stopLive, useLive } from "@/lib/liveRadio";

const ZONES: [name: string, places: string[], songs?: string][] = [
  ["America", ["Seattle", "New York"]],
  ["Europe", ["London", "Paris", "Italy"]],
  ["Kazakhstan", ["Kazakhstan", "Almaty"], "Kazakh songs"],
  ["Korea", ["Seoul", "Korea"], "K-pop"],
  ["Japan", [], "Japanese city pop"],
];
let kept: Station[] | null = null; // for the next time the dial opens

export function WorldRadio() {
  const [list, setList] = useState<Station[] | null>(kept);
  const [failed, setFailed] = useState(false);
  const [at, setAt] = useState(0);
  const live = useLive();
  const turn = useRef(0);
  const start = (l: Station[]) => {
    const last = l.findIndex((s) => s.id === (live?.station.id ?? lastSpot()));
    setAt(last >= 0 ? last : Math.max(0, l.findIndex((s) => s.place === "Almaty")));
  };
  const load = () => {
    setFailed(false);
    fetch("/api/radio")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((all: Station[]) => {
        const l = playable(all);
        kept = l;
        start(l);
        setList(l);
      })
      .catch(() => setFailed(true));
  };
  useEffect(() => {
    if (list) start(list);
    else load();
    return () => clearTimeout(turn.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const station = list?.[at];
  const on = !!live && live.station.id === station?.id;
  const to = (i: number) => {
    if (!list || i < 0 || i >= list.length) return;
    setAt(i);
    keepSpot(list[i].id);
    clearTimeout(turn.current);
    // While it plays, the music follows the needle. A moment later, so passing by stays quiet.
    if (live) turn.current = window.setTimeout(() => playLive(list[i]), 450);
  };
  const spot = (i: number) => `${list && list.length > 1 ? (100 * i) / (list.length - 1) : 50}%`;
  return (
    <section className="panel world-radio" aria-labelledby="worldRadioH">
      <h2 id="worldRadioH">World radio</h2>
      {!station ? (
        <p role="status">
          {failed ? (
            <>
              The list of stations didn’t answer.{" "}
              <button className="link" onClick={load}>
                Try again
              </button>
            </>
          ) : (
            "Looking for stations…"
          )}
        </p>
      ) : (
        <>
          <div className="dial" data-on={on && live.is === "on" ? "" : undefined}>
            <div className="dial-scale" aria-hidden="true">
              {list.map((s, i) => (
                <i key={s.id} style={{ left: spot(i) }} />
              ))}
              {ZONES.map(([name, places, songs]) => {
                const mine = list.flatMap((s, i) => (places.includes(s.place) || s.plays === songs ? [i] : []));
                return mine.length ? (
                  <span key={name} style={{ left: spot((mine[0] + mine[mine.length - 1]) / 2) }}>
                    {name}
                  </span>
                ) : null;
              })}
              <b style={{ "--at": spot(at) } as CSSProperties} />
            </div>
            <input type="range" min={0} max={list.length - 1} step={1} value={at} onChange={(e) => to(Number(e.target.value))} aria-label="Station" aria-valuetext={`${station.name}, ${station.place}`} />
          </div>
          <p className="dial-now" role="status">
            <b>{station.name}</b>
            <span>
              {station.place === "online" ? `Online, ${station.plays}` : `${station.place[0].toUpperCase()}${station.place.slice(1)}, ${station.plays}`}
              {on && live.is === "tuning" && ". Tuning in…"}
              {on && live.is === "silent" && (live.blocked ? ". Your browser blocked the sound. Allow sound for this site in its settings, then press Stop and Play." : ". It doesn’t play right now, try another one.")}
            </span>
          </p>
          {on && live.is === "silent" && (
            <p className="sub dial-why">
              The browser says: {live.why}.{" "}
              <a href={station.url} target="_blank" rel="noreferrer">
                Open the station by itself
              </a>
            </p>
          )}
          <div className="row">
            <button className="btn" onClick={() => (clearTimeout(turn.current), on ? stopLive() : playLive(station))}>
              {on ? "Stop" : "Play"}
            </button>
            {on && live.is === "on" && (
              <CatchSong key={station.id} station={station} className="btn plain catch-big">
                Save this song
              </CatchSong>
            )}
            <button className="btn plain" onClick={() => to(at - 1)} disabled={at === 0}>
              Back
            </button>
            <button className="btn plain" onClick={() => to(at + 1)} disabled={at === list.length - 1}>
              Next
            </button>
            {station.home && (
              <a href={station.home} target="_blank" rel="noreferrer">
                About this station
              </a>
            )}
          </div>
          <p className="sub">
            These are live, so there are real ads and real people talking. The sound comes straight from the station and uses your internet. The list is from <a href="https://www.radio-browser.info/">Radio Browser</a>.
            {inEdge() && " A few stations don’t work in Edge, so they’re only on the dial in other browsers."}
          </p>
          <Caught />
        </>
      )}
    </section>
  );
}

const FEW = 5;
const NONE = { version: 0, value: readSongs(null) };
// The songs you pressed the heart on.
function Caught() {
  const { value, change, check } = useSave(SONGS, readSongs, NONE);
  const [all, setAll] = useState(false);
  useEffect(() => {
    void check();
    return onCaught(() => void check());
  }, [check]);
  if (!value.list.length) return null;
  return (
    <div className="caught">
      <h3>Songs you caught</h3>
      <ul>
        {(all ? value.list : value.list.slice(0, FEW)).map((g) => (
          <li key={g.id}>
            <p>
              <b>{g.song}</b>
              <span className="sub">
                {g.station}, {new Date(g.at).toLocaleDateString("en-US", { timeZone: "Asia/Almaty", month: "long", day: "numeric" })}
              </span>
            </p>
            <a href={onSpotify(g.song)} target="_blank" rel="noreferrer" aria-label={`Find ${g.song} on Spotify`}>
              Find on Spotify
            </a>
            <button
              className="link"
              aria-label={`Remove ${g.song}`}
              onClick={() => {
                void change(dropSong(g.id));
                toast("Removed.", () => void change(addSong(g)));
              }}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
      {value.list.length > FEW && !all && (
        <button className="link" onClick={() => setAll(true)}>
          Show all {value.list.length}
        </button>
      )}
    </div>
  );
}
