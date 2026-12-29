import { useSyncExternalStore } from "react";

// The sounds themselves are in public/fun/sound.js, which the pet page uses too.
export type SoundName = "nom" | "flip" | "party" | "lullaby" | "rain" | "wind";
interface PetSound {
  isOn(): boolean;
  set(on: boolean): void; // from a click
  play(name: SoundName, how?: { voice?: number }): Promise<boolean>;
  weather(now: { rain: number; wind: boolean } | null): void;
  tune(what: "on" | "off" | "next" | number, seed?: number): Promise<void>; // the radio, from a click
  onAir(): OnAir | null;
  score(song: number, seed: number, bars: number): Score;
  say(text: string, voice: number): Promise<number>; // a voice message, from a click. How many seconds, 0 without sound
  hushVoice(): void;
}
export interface Score {
  beat: number;
  notes: { at: number; on: boolean; bar: number; beat: number; high: number }[]; // "on" a whole beat, "high" is 0 to 7
}
export interface OnAir {
  name: string;
  game: boolean; // belongs to a game, which stops it
  beat: number; // seconds
  start: number; // performance.now() of the first beat
}
declare global {
  interface Window {
    PetSound?: PetSound;
  }
}

let loading: Promise<PetSound | undefined> | null = null;
export const loadSounds = () =>
  (loading ??= new Promise((done) => {
    if (window.PetSound) return done(window.PetSound);
    const s = Object.assign(document.createElement("script"), { src: "/fun/sound.js" });
    s.onload = () => {
      done(window.PetSound);
      window.dispatchEvent(new Event("pet-sound"));
    };
    s.onerror = () => {
      loading = null; // so the next page tries again
      s.remove();
      done(undefined);
    };
    document.head.append(s);
  }));
export const play = (name: SoundName, how?: { voice?: number }) => void window.PetSound?.play(name, how);

const watch = (f: () => void) => {
  window.addEventListener("pet-sound", f);
  return () => window.removeEventListener("pet-sound", f);
};
// null until it's loaded
export const useSoundOn = () => useSyncExternalStore(watch, () => window.PetSound?.isOn() ?? null, () => null);

const watchRadio = (f: () => void) => {
  window.addEventListener("pet-radio", f);
  return () => window.removeEventListener("pet-radio", f);
};
let last: OnAir | null = null; // the same object until it changes
const onAir = () => {
  const now = window.PetSound?.onAir() ?? null;
  if (now?.start !== last?.start) last = now;
  return last;
};
export const useRadio = () => useSyncExternalStore(watchRadio, onAir, () => null);
export const radio = async (what: "on" | "off" | "next" | number, seed?: number) => (await loadSounds())?.tune(what, seed);

// Starts the clock of a game, with its song or without a sound. Gives the time of the
// first beat, and whether you can hear it.
export async function startSong(song: number, music: boolean, seed?: number): Promise<{ start: number; heard: boolean }> {
  await radio(music ? song : "off", seed);
  const now = music ? window.PetSound?.onAir() : null;
  return { start: now?.start ?? performance.now() + 120, heard: !!now };
}
export const stopSong = () => {
  if (window.PetSound?.onAir()?.game) void radio("off");
};
