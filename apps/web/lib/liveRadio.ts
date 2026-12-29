import { useSyncExternalStore } from "react";
import { DIAL, type Station } from "@/lib/dial";
import { radio, useRadio, type OnAir } from "@/lib/sound";
import { store, toast } from "@/lib/stage";

// A real station from the dial. It only starts from a button, keeps playing when you go to
// another page, and there's never more than one kind of music at a time.
export interface Live {
  station: Station;
  is: "tuning" | "on" | "silent"; // silent: it doesn't play
  why?: string; // what the browser said about that
  blocked?: boolean; // the browser didn't want any sound at all, so it's not the station
  air: OnAir; // so the squad can dance. Nobody knows the real beat
}
const live = store<Live | null>(null);
export const useLive = () => useSyncExternalStore(live.subscribe, live.get, live.server);
export function useMusic(): OnAir | null {
  const own = useRadio();
  const now = useLive();
  return own ?? (now?.is === "on" ? now.air : null);
}

// Edge gets the sound of an endless station but doesn't start it, sometimes for minutes
// (Edge 159, December 2026: 2 of 20 stations started within 15 seconds). When the page reads
// the station itself and hands it over in pieces, it starts right away. A few stations don't
// let a page do that, so they aren't on the dial in Edge. Other browsers don't need any of this.
export const inEdge = () => /\bEdgA?\//.test(navigator.userAgent);
const CLOSED = new Set(DIAL.filter((s) => s.closed).map((s) => s.id));
export const playable = (list: Station[]) => (inEdge() ? list.filter((s) => !CLOSED.has(s.id)) : list);

let reading: AbortController | null = null;
async function inPieces(s: HTMLAudioElement, url: string, { signal }: AbortController, usual: () => void) {
  const media = new MediaSource();
  const opened = new Promise((done) => media.addEventListener("sourceopen", done, { once: true }));
  const address = URL.createObjectURL(media);
  s.src = address;
  let begun = false;
  try {
    const [r] = await Promise.all([fetch(url, { signal, cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer" }), opened]);
    if (!r.ok || !r.body) throw new Error(`the station said ${r.status}`);
    const box = media.addSourceBuffer(/aac/i.test(r.headers.get("content-type") ?? "") ? "audio/aac" : "audio/mpeg");
    const finish = (work: () => void) =>
      new Promise((done) => {
        box.addEventListener("updateend", done, { once: true });
        work();
      });
    const from = r.body.getReader();
    for (;;) {
      const { done, value } = await from.read();
      // When it ends or breaks, the player runs dry and says so after 15 seconds.
      if (done || signal.aborted) return;
      await finish(() => box.appendBuffer(value));
      begun = true;
      // What you've already heard isn't kept, or an evening of radio fills the memory.
      if (box.buffered.length && s.currentTime - box.buffered.start(0) > 60) await finish(() => box.remove(0, s.currentTime - 20));
    }
  } catch {
    if (!signal.aborted && !begun) usual();
  } finally {
    URL.revokeObjectURL(address);
  }
}

let sound: HTMLAudioElement | null = null;
let patience = 0;
const now = (is: "tuning" | "on") => {
  const l = live.get();
  if (l && l.is !== is) live.set({ ...l, is, why: undefined, blocked: undefined });
};
const fail = (why: string, blocked = false) => {
  clearTimeout(patience);
  const l = live.get();
  if (l) live.set({ ...l, is: "silent", why, blocked });
};
const wait = () => {
  clearTimeout(patience);
  patience = window.setTimeout(() => fail(`nothing came for 15 seconds (network ${sound?.networkState}, ready ${sound?.readyState})`), 15_000);
};
function speaker() {
  if (sound) return sound;
  sound = new Audio();
  sound.preload = "none";
  sound.volume = 0.7;
  sound.addEventListener("playing", () => (clearTimeout(patience), now("on")));
  sound.addEventListener("waiting", () => live.get() && (now("tuning"), wait()));
  sound.addEventListener("error", () => live.get() && fail(`error ${sound?.error?.code ?? "without a number"}${sound?.error?.message ? `, ${sound.error.message}` : ""}`));
  // Stopped from the lock screen or the headphones.
  sound.addEventListener("pause", () => live.get()?.is === "on" && stopLive());
  // The room's own songs and the games want to be alone.
  window.addEventListener("pet-radio", () => window.PetSound?.onAir() && stopLive());
  return sound;
}
export function stopLive() {
  if (!live.get()) return;
  clearTimeout(patience);
  reading?.abort();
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
  reading?.abort();
  const usual = () => {
    s.src = station.url;
    start(s, station);
  };
  if (!inEdge() || !window.MediaSource) usual();
  else {
    void inPieces(s, station.url, (reading = new AbortController()), usual);
    start(s, station);
  }
  if ("mediaSession" in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: station.name, artist: `${station.place}, ${station.plays}` });
}
const start = (s: HTMLAudioElement, station: Station) =>
  s.play().catch((e: unknown) => {
    // Turning the dial again stops the last one, which isn't a mistake.
    const l = live.get();
    if (l?.station.id !== station.id || (e instanceof DOMException && e.name === "AbortError")) return;
    const name = e instanceof Error || e instanceof DOMException ? e.name : "";
    if (name === "NotAllowedError") fail(`${name}, ${(e as Error).message}`, true);
    else if (l.is !== "silent") fail(e instanceof Error || e instanceof DOMException ? `${name}, ${e.message}` : "nothing"); // the error itself says more
  });

// The heart: asks our server what the station plays right now. It's saved there.
const CAUGHT = "song-caught";
export async function catchSong(station: Station): Promise<void> {
  const r = await fetch("/api/radio/song", { method: "POST", redirect: "manual", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: station.id }) })
    .then((r) => (r.ok ? (r.json() as Promise<{ song: string | null; had?: boolean }>) : null))
    .catch(() => null);
  toast(!r ? "That didn’t work. Check your internet and try again." : !r.song ? `${station.name} doesn’t say what this is right now.` : r.had ? `You already have “${r.song}”.` : `Caught “${r.song}”.`);
  if (r?.song && !r.had) window.dispatchEvent(new Event(CAUGHT));
}
export const onCaught = (f: () => void) => {
  window.addEventListener(CAUGHT, f);
  return () => window.removeEventListener(CAUGHT, f);
};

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
