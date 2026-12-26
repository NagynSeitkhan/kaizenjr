"use client";

import { useEffect, useImperativeHandle, useRef, useSyncExternalStore, type Ref } from "react";
import { artStore, type Character, type Pet } from "@/lib/stage";

interface State {
  mood: string;
  moods: Record<string, string>;
  asleep: boolean;
  sleepy: boolean;
  flying: boolean;
  cheering: boolean;
}
interface Stage {
  show(parts: Character[], wear: Pet["wear"]): Promise<void>;
  set(state: State): void;
  act(who: string, what: "flip"): void;
  poke(x: number, y: number): void;
  cheer(): void;
  chomp(who?: string): void;
  mouth(who: string): { x: number; y: number } | null;
  stop(): void;
}
declare global {
  interface Window {
    PetArt?: { stage(canvas: HTMLCanvasElement): Stage; dress(img: HTMLImageElement, part: Character, wear: Pet["wear"]): HTMLCanvasElement };
  }
}
export type ArtHandle = Pick<Stage, "poke" | "cheer" | "chomp" | "act" | "mouth">;

let script: Promise<void> | null = null;
export const artReady = () =>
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
export function ArtPet({ handle, wear, state }: { handle: Ref<ArtHandle>; wear: Pet["wear"]; state: State }) {
  const parts = useSyncExternalStore(artStore.subscribe, artStore.get, artStore.server);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Stage | null>(null);
  const now = useRef({ parts, wear, state });
  now.current = { parts, wear, state };
  // Both arrive as new objects with every message, so compare what's in them.
  const worn = Object.keys(wear).join();
  const how = JSON.stringify(state);

  useEffect(() => {
    let gone = false;
    artReady()
      .then(() => {
        if (gone || !canvas.current || !window.PetArt) return;
        stage.current = window.PetArt.stage(canvas.current);
        stage.current.set(now.current.state);
        return stage.current.show(now.current.parts, now.current.wear);
      })
      .catch(() => undefined); // no pictures this time, but the page still works
    return () => {
      gone = true;
      stage.current?.stop();
      stage.current = null;
    };
  }, []);
  useEffect(() => void stage.current?.show(parts, now.current.wear).catch(() => undefined), [parts, worn]);
  useEffect(() => stage.current?.set(now.current.state), [how]);
  useImperativeHandle(handle, () => ({
    poke: (x, y) => stage.current?.poke(x, y),
    cheer: () => stage.current?.cheer(),
    chomp: (who) => stage.current?.chomp(who),
    mouth: (who) => stage.current?.mouth(who) ?? null,
    act: (who, what) => stage.current?.act(who, what),
  }));
  return <canvas ref={canvas} aria-hidden="true" />;
}
