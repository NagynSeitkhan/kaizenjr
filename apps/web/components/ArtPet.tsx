"use client";

import { useEffect, useImperativeHandle, useRef, useSyncExternalStore, type Ref } from "react";
import { artStore, type Character } from "@/lib/stage";

interface Stage {
  show(parts: Character[]): Promise<void>;
  set(state: { mood?: string; asleep?: boolean; flying?: boolean }): void;
  poke(x: number, y: number): void;
  cheer(): void;
  chomp(): void;
  stop(): void;
}
declare global {
  interface Window {
    PetArt?: { stage(canvas: HTMLCanvasElement): Stage };
  }
}
export type ArtHandle = Pick<Stage, "poke" | "cheer" | "chomp">;

let script: Promise<void> | null = null;
const ready = () =>
  (script ??= new Promise<void>((done, fail) => {
    if (window.PetArt) return done();
    const s = Object.assign(document.createElement("script"), { src: "/fun/pet-art.js", onload: () => done() });
    s.onerror = () => {
      script = null; // so the next page tries again
      s.remove();
      fail(new Error("pet-art.js didn't load"));
    };
    document.head.append(s);
  }));

// Your own pictures as the pet. The study pet page uses the same script, and sends
// the pictures here through PetFrame.
export function ArtPet({ handle, mood, asleep, flying }: { handle: Ref<ArtHandle>; mood: string; asleep: boolean; flying: boolean }) {
  const parts = useSyncExternalStore(artStore.subscribe, artStore.get, artStore.server);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Stage | null>(null);
  const now = useRef({ parts, mood, asleep, flying });
  now.current = { parts, mood, asleep, flying };

  useEffect(() => {
    let gone = false;
    ready()
      .then(() => {
        if (gone || !canvas.current || !window.PetArt) return;
        stage.current = window.PetArt.stage(canvas.current);
        stage.current.set(now.current);
        return stage.current.show(now.current.parts);
      })
      .catch(() => undefined); // no pictures this time, but the page still works
    return () => {
      gone = true;
      stage.current?.stop();
      stage.current = null;
    };
  }, []);
  useEffect(() => void stage.current?.show(parts).catch(() => undefined), [parts]);
  useEffect(() => stage.current?.set({ mood, asleep, flying }), [mood, asleep, flying]);
  useImperativeHandle(handle, () => ({
    poke: (x, y) => stage.current?.poke(x, y),
    cheer: () => stage.current?.cheer(),
    chomp: () => stage.current?.chomp(),
  }));
  return <canvas ref={canvas} aria-hidden="true" />;
}
