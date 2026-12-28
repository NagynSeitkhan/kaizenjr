import { useSyncExternalStore } from "react";
import { DIAL, type Station } from "@/lib/dial";
import { radio, useRadio, type OnAir } from "@/lib/sound";
import { store } from "@/lib/stage";

// A real station from the dial. It only starts from a button, keeps playing when you go to
// another page, and there's never more than one kind of music at a time.
export interface Live {
  station: Station;
  is: "tuning" | "on" | "silent"; // silent: it doesn't answer
  air: OnAir; // so the squad can dance. Nobody knows the real beat
}
const live = store<Live | null>(null);
export const useLive = () => useSyncExternalStore(live.subscribe, live.get, live.server);
export function useMusic(): OnAir | null {
  const own = useRadio();
  const now = useLive();
  return own ?? (now?.is === "on" ? now.air : null);
}

let sound: HTMLAudioElement | null = null;
let patience = 0;
const now = (is: Live["is"]) => {
  const l = live.get();
  if (l && l.is !== is) live.set({ ...l, is });
};
const wait = () => {
  clearTimeout(patience);
  patience = window.setTimeout(() => now("silent"), 15_000);
};
function speaker() {
  if (sound) return sound;
  sound = new Audio();
  sound.preload = "none";
  sound.volume = 0.7;
  sound.addEventListener("playing", () => (clearTimeout(patience), now("on")));
  sound.addEventListener("waiting", () => live.get() && (now("tuning"), wait()));
  sound.addEventListener("error", () => live.get() && (clearTimeout(patience), now("silent")));
  // Stopped from the lock screen or the headphones.
  sound.addEventListener("pause", () => live.get()?.is === "on" && stopLive());
  // The room's own songs and the games want to be alone.
  window.addEventListener("pet-radio", () => window.PetSound?.onAir() && stopLive());
  return sound;
}
export function stopLive() {
  if (!live.get()) return;
  clearTimeout(patience);
  live.set(null);
  sound?.pause();
  sound?.removeAttribute("src"); // or it keeps loading
  sound?.load();
}
// From a click.
export function playLive(station: Station) {
  const s = speaker();
  if (window.PetSound?.onAir()) void radio("off");
  live.set({ station, is: "tuning", air: { name: station.name, game: false, beat: 0.6, start: performance.now() } });
  wait();
  s.src = station.url;
  s.play().catch((e: unknown) => {
    // Turning the dial again stops the last one, which isn't a mistake.
    if (live.get()?.station.id === station.id && !(e instanceof DOMException && e.name === "AbortError")) now("silent");
  });
  if ("mediaSession" in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: station.name, artist: `${station.place}, ${station.plays}` });
}

const LAST = "dial"; // where the needle was, on this device
export const lastSpot = () => {
  try {
    return localStorage.getItem(LAST) ?? "";
  } catch {
    return "";
  }
};
export const keepSpot = (id: string) => {
  try {
    if (DIAL.some((s) => s.id === id)) localStorage.setItem(LAST, id);
  } catch {}
};
