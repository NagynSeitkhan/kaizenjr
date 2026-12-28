"use client";

import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useSyncExternalStore, type Ref } from "react";
import { artStore, type Character, type Pet } from "@/lib/stage";

export interface State {
  mood: string;
  moods: Record<string, string>;
  asleep: boolean;
  sleepy: boolean;
  flying: boolean;
  cheering: boolean;
}
export interface Stage {
  show(parts: Character[], wear: Pet["wear"]): Promise<void>;
  set(state: State): void;
  act(who: string, what: "flip" | "hop" | "wiggle"): void;
  poke(x: number, y: number): void;
  cheer(): void;
  chomp(who?: string): void;
  mouth(who: string): { x: number; y: number } | null;
  stop(): void;
}
declare global {
  interface Window {
    PetArt?: { stage(canvas: HTMLCanvasElement): Stage; dress(img: HTMLImageElement, part: Character, wear: Pet["wear"]): HTMLCanvasElement; wearSvg(item: string, x: number, y: number, size: number, turn: number, color: string, flip?: boolean, gem?: string): string };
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

// The canvas moves along to the next page instead of being made again there, so
// nobody disappears for a moment while the pictures load.
let shared: { canvas: HTMLCanvasElement; stage: Stage; showing: string } | null = null;

// The star of the day stands in the middle of the front row.
function inTheMiddle(all: Character[], star: string | undefined) {
  const on = all.filter((p) => !p.off);
  const from = on.findIndex((p) => p.id === star);
  if (from < 0) return on;
  const front = on.length <= 3 ? on.length : Math.ceil(on.length / 2);
  const to = on.length - front + Math.floor((front - 1) / 2);
  [on[from], on[to]] = [on[to], on[from]];
  return on;
}

// Your own pictures as the pet. The study pet page uses the same script, and sends
// the pictures here through PetFrame.
export function ArtPet({ handle, wear, state, star }: { handle: Ref<ArtHandle>; wear: Pet["wear"]; state: State; star?: string }) {
  const all = useSyncExternalStore(artStore.subscribe, artStore.get, artStore.server);
  const parts = inTheMiddle(all, star);
  const box = useRef<HTMLSpanElement>(null);
  // Both arrive as new objects with every message, so compare what's in them.
  const showing = JSON.stringify([wear, parts.map((p) => [p.id, p.src.length])]);
  const how = JSON.stringify(state);
  const now = useRef({ parts, wear, state, showing });
  now.current = { parts, wear, state, showing };
  function show() {
    if (!shared || shared.canvas.parentNode !== box.current || shared.showing === now.current.showing) return;
    shared.showing = now.current.showing;
    shared.stage.show(now.current.parts, now.current.wear).catch(() => shared && (shared.showing = ""));
  }

  useLayoutEffect(() => {
    const here = box.current!;
    let gone = false;
    const enter = () => {
      if (gone || !window.PetArt) return;
      if (!shared) {
        const canvas = document.createElement("canvas");
        shared = { canvas, stage: window.PetArt.stage(canvas), showing: "" };
      }
      here.append(shared.canvas);
      shared.stage.set(now.current.state);
      show();
    };
    if (shared) enter();
    else artReady().then(enter, () => undefined); // no pictures this time, but the page still works
    return () => {
      gone = true;
      if (shared?.canvas.parentNode === here) shared.canvas.remove();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(show, [showing]);
  useEffect(() => shared?.stage.set(now.current.state), [how]);
  useImperativeHandle(handle, () => ({
    poke: (x, y) => shared?.stage.poke(x, y),
    cheer: () => shared?.stage.cheer(),
    chomp: (who) => shared?.stage.chomp(who),
    mouth: (who) => shared?.stage.mouth(who) ?? null,
    act: (who, what) => shared?.stage.act(who, what),
  }));
  return <span ref={box} className="art" aria-hidden="true" />;
}
