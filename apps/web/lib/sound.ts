import { useSyncExternalStore } from "react";

// The sounds themselves are in public/fun/sound.js, which the pet page uses too.
export type SoundName = "nom" | "flip" | "party" | "lullaby" | "rain" | "wind";
interface PetSound {
  isOn(): boolean;
  set(on: boolean): void; // from a click
  play(name: SoundName, how?: { voice?: number }): Promise<boolean>;
  weather(now: { rain: number; wind: boolean } | null): void;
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
