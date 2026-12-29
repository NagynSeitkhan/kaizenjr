"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { useDash } from "@/components/Dash";
import type { Station } from "@/lib/dial";
import { catchSong, stopLive, useLive } from "@/lib/liveRadio";
import { loadSounds, play, radio, useRadio, useSoundOn, type SoundName } from "@/lib/sound";
import { lastFed, petStore } from "@/lib/stage";
import { WINDY } from "@/lib/weather";

// The sounds that don't belong to one page: rain and wind when it's like that
// outside, and a lullaby when the squad goes to bed. Eating and flipping are in
// Scene.
export function Sounds() {
  const { look, picture, weather } = useDash();
  const pet = useSyncExternalStore(petStore.subscribe, petStore.get, petStore.server);
  const ready = useSoundOn() !== null;
  useEffect(() => void loadSounds(), []);

  const quiet = pet?.bed?.phase === "asleep"; // someone is sleeping, so no rain all night
  const indoors = !picture && (look === "concert" || !!pet?.wear.stage);
  const rain = weather?.falls === "rain" ? weather.much : 0;
  const wind = (weather?.wind ?? 0) >= WINDY;
  useEffect(() => {
    if (ready) window.PetSound?.weather(quiet || indoors ? null : { rain, wind });
  }, [ready, quiet, indoors, rain, wind]);

  const tucked = pet?.bed ? pet.bed.tucked : null;
  const before = useRef<boolean | null>(null);
  useEffect(() => {
    const now = before.current === false && tucked === true && !document.hidden;
    before.current = tucked;
    if (!now) return;
    // Going to bed can also finish a task. Then she eats first.
    let later = 0;
    const timer = setTimeout(() => {
      if (Date.now() - lastFed() > 1500) play("lullaby");
      else later = window.setTimeout(() => play("lullaby"), 2700);
    }, 300);
    return () => {
      clearTimeout(timer);
      clearTimeout(later);
    };
  }, [tucked]);
  return null;
}

// The little speaker on the front page.
export function SoundButton() {
  const on = useSoundOn();
  if (on === null) return null;
  return (
    <button className="speaker" onClick={() => window.PetSound?.set(!on)} aria-pressed={on} aria-label="Sounds" title={on ? "Turn sounds off" : "Turn sounds on"}>
      <svg viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges">
        <path d="M1 5h3V4h1V3h1V2h2v12H6v-1H5v-1H4v-1H1Z" />
        {on ? <path d="M10 6h1v4h-1zM12 4h1v1h1v6h-1v1h-1v-1h1V5h-1z" /> : <path d="M10 5h1v1h1v1h1V6h1V5h1v1h-1v1h-1v2h1v1h1v1h-1v-1h-1V9h-1v1h-1v1h-1v-1h1V9h1V7h-1V6h-1z" />}
      </svg>
    </button>
  );
}

const TRY: [SoundName, string][] = [
  ["nom", "Nom"],
  ["flip", "Flip"],
  ["party", "Full day"],
  ["lullaby", "Lullaby"],
  ["rain", "Rain"],
  ["wind", "Wind"],
];
export function SoundPanel() {
  const on = useSoundOn();
  return (
    <section className="panel" aria-labelledby="soundH">
      <h2 id="soundH">Sounds</h2>
      <p className="sub">Small sounds when the squad eats, flips, finishes a day or goes to bed, and quiet rain or wind when it’s like that in Astana. This is only for the device you’re on.</p>
      <div className="row">
        <button className="btn" disabled={on === null} onClick={() => window.PetSound?.set(!on)}>
          {on ? "Turn sounds off" : "Turn sounds on"}
        </button>
      </div>
      {on && (
        <>
          <p className="sub" style={{ marginTop: "1.1rem" }}>
            Try them:
          </p>
          <div className="row">
            {TRY.map(([name, text]) => (
              <button key={name} className="btn plain" onClick={() => play(name)}>
                {text}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

// What's playing, on every page, so there's always a way to stop it. It only
// ever starts from a button.
export function RadioBar() {
  const now = useRadio();
  const live = useLive();
  if (live)
    return (
      <div className="radio-bar" role="group" aria-label="World radio">
        <Note />
        <span>{live.is === "on" ? live.station.name : live.is === "tuning" ? "Tuning in…" : "No answer"}</span>
        {live.is === "on" && <CatchSong key={live.station.id} station={live.station} />}
        <button onClick={stopLive}>Stop</button>
      </div>
    );
  if (!now || now.game) return null;
  return (
    <div className="radio-bar" role="group" aria-label="Room radio">
      <Note />
      <span>{now.name}</span>
      <button onClick={() => void radio("next")}>Next song</button>
      <button onClick={() => void radio("off")}>Stop</button>
    </div>
  );
}
export function CatchSong({ station, className, children }: { station: Station; className?: string; children?: ReactNode }) {
  const [busy, setBusy] = useState(false);
  return (
    <button className={className ?? "catch-song"} disabled={busy} onClick={() => (setBusy(true), void catchSong(station).then(() => setBusy(false)))} {...(children ? {} : { "aria-label": "Save this song", title: "Save this song" })}>
      <svg className="heart-mark" viewBox="0 0 9 8" shapeRendering="crispEdges" aria-hidden="true">
        <path d="M1 0h2v1h1v1h1v-1h1v-1h2v1h1v3h-1v1h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h-1v-1h-1v-3h1z" />
      </svg>
      {children && (busy ? "Listening…" : children)}
    </button>
  );
}
export const Note = () => (
  <svg className="note-mark" viewBox="0 0 9 10" shapeRendering="crispEdges" aria-hidden="true">
    <path d="M3 0h6v8h-1v1h-3v-3h3v-3h-4v6h-1v1h-3v-3h3z" />
  </svg>
);
