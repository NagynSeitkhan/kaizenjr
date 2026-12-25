"use client";

import { newId } from "@/lib/pictures";
import { store } from "@/lib/stage";

// The essay desk's save. Every key press goes into this browser right away, and
// public/fun/sync.js (the pet uses it too) brings it to the other devices.
export type Kind = "1" | "2" | "full";
export interface Part {
  id: "1" | "2"; // Task 1 or Task 2
  topic: string;
  text: string;
  pic: string;
  bell: number; // words when the time ran out, -1 before that
}
export interface Essay {
  id: string;
  kind: Kind;
  day: string;
  parts: Part[];
  left: number; // seconds on a stopped clock. Below zero after the time ran out
  ends: number; // when a running clock reaches zero, 0 while it's stopped
  began: boolean;
  edited: number;
  done: number; // when it was finished, 0 before that
  band: number; // 0 without one
  note: string;
}
export const LIMIT: Record<Kind, number> = { "1": 20 * 60, "2": 40 * 60, full: 60 * 60 };
export const NEEDED = { "1": 150, "2": 250 };
export const NAME: Record<Kind, string> = { "1": "Task 1", "2": "Task 2", full: "Both tasks" };

// Like the exam: things between spaces, so "well-known" is one word and a dash isn't any.
export const countWords = (text: string) => text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
export const wordsIn = (e: Essay) => e.parts.reduce((sum, p) => sum + countWords(p.text), 0);
export const secondsLeft = (e: Essay, now: number) => (e.ends ? Math.ceil((e.ends - now) / 1000) : e.left);
export const minutesUsed = (e: Essay) => Math.max(1, Math.round((LIMIT[e.kind] - e.left) / 60));
export const minutesText = (n: number) => `${n} ${n === 1 ? "minute" : "minutes"}`;
export const isEmpty = (e: Essay) => !e.parts.some((p) => p.text.trim());

const text = (x: unknown, max: number) => (typeof x === "string" ? x.slice(0, max) : "");
const number = (x: unknown, or = 0) => (typeof x === "number" && Number.isFinite(x) ? x : or);
/* eslint-disable @typescript-eslint/no-explicit-any */
function cleanEssay(x: any): Essay | null {
  if (!x || typeof x.id !== "string" || !Object.hasOwn(LIMIT, x.kind) || !/^\d{4}-\d\d-\d\d$/.test(x.day)) return null;
  const ids: Part["id"][] = x.kind === "full" ? ["1", "2"] : [x.kind];
  return {
    id: x.id,
    kind: x.kind,
    day: x.day,
    parts: ids.map((id) => {
      const p = (Array.isArray(x.parts) ? x.parts : []).find((y: any) => y?.id === id);
      return { id, topic: text(p?.topic, 2000), text: text(p?.text, 30000), pic: /^[a-z0-9]{8,30}$/.test(p?.pic) ? p.pic : "", bell: number(p?.bell, -1) };
    }),
    left: number(x.left, LIMIT[x.kind as Kind]),
    ends: number(x.ends),
    began: !!x.began,
    edited: number(x.edited),
    done: number(x.done),
    band: x.band >= 1 && x.band <= 9 && Number.isInteger(x.band * 2) ? x.band : 0,
    note: text(x.note, 4000),
  };
}
interface Doc {
  v: 1;
  list: Essay[];
}
const cleanDoc = (x: any): Doc => ({ v: 1, list: (Array.isArray(x?.list) ? x.list : []).map(cleanEssay).filter(Boolean) as Essay[] });

const KEY = "essay-desk-v1";
export const desk = store<{ ready: boolean; checked: boolean; list: Essay[] }>({ ready: false, checked: false, list: [] });
export const deskStatus = store<{ text: string; login?: boolean }>({ text: "" });
let agreed: { version: number; base: Doc } | null = null; // the last version this browser and the dashboard both had
let sync: { changed: () => void; pull: () => void } | null = null;
let started = false;
let lastKey = 0;

const doc = (): Doc => ({ v: 1, list: desk.get().list });
function save(list: Essay[]) {
  desk.set({ ...desk.get(), list });
  try {
    localStorage.setItem(KEY, JSON.stringify(doc()));
    if (agreed) localStorage.setItem(`${KEY}-sync`, JSON.stringify(agreed));
  } catch {
    deskStatus.set({ text: "This browser can't save. Keep the page open until it says Synced." });
  }
}
function change(list: Essay[]) {
  save(list);
  sync?.changed();
}

// Runs once and keeps going while you visit other pages, so nothing is left behind.
export function openDesk() {
  if (started) return;
  started = true;
  const read = (key: string) => {
    try {
      return JSON.parse(localStorage.getItem(key) ?? "null");
    } catch {
      return null;
    }
  };
  const old = read(`${KEY}-sync`);
  if (old?.version && old.base) agreed = { version: old.version, base: cleanDoc(old.base) };
  desk.set({ ready: true, checked: false, list: cleanDoc(read(KEY)).list });
  const begin = () => {
    const both = (window as any).FunSync.bothTexts("\n\n");
    sync = (window as any).FunSync.start({
      key: "essays",
      blank: cleanDoc(null),
      version: agreed?.version,
      base: agreed?.base,
      rules: { text: both, note: both },
      read: doc,
      busy: () => Date.now() - lastKey < 1500, // never under your fingers
      say: (text: string, login?: boolean) => {
        deskStatus.set({ text, login });
        if (!/^Syncing/.test(text) && !desk.get().checked) desk.set({ ...desk.get(), checked: true });
      },
      keep: (version: number, base: Doc) => {
        agreed = { version, base };
        save(desk.get().list);
      },
      adopt: (next: unknown, version: number, base: Doc) => {
        agreed = { version, base };
        save(cleanDoc(next).list);
      },
    });
  };
  if ((window as any).FunSync) return begin();
  const script = document.createElement("script");
  script.src = "/fun/sync.js";
  script.onload = begin;
  script.onerror = () => {
    deskStatus.set({ text: "Offline, saved here" });
    desk.set({ ...desk.get(), checked: true });
  };
  document.head.append(script);
}

export function newEssay(kind: Kind, day: string, topic = ""): string {
  const ids: Part["id"][] = kind === "full" ? ["1", "2"] : [kind];
  const last = ids.length - 1; // a question from the plan is for Task 2 in a full test
  const parts = ids.map((id, i) => ({ id, topic: i === last ? topic : "", text: "", pic: "", bell: -1 }));
  const id = newId();
  change([...desk.get().list, { id, kind, day, parts, left: LIMIT[kind], ends: 0, began: false, edited: 0, done: 0, band: 0, note: "" }]);
  return id;
}
export function edit(id: string, what: (e: Essay) => Partial<Essay>) {
  change(desk.get().list.map((e) => (e.id === id ? { ...e, ...what(e) } : e)));
}
export function editPart(id: string, part: Part["id"], what: Partial<Part>) {
  if ("text" in what || "topic" in what) lastKey = Date.now();
  edit(id, (e) => ({ ...("text" in what && { edited: Date.now() }), parts: e.parts.map((p) => (p.id === part ? { ...p, ...what } : p)) }));
}
export function remove(id: string): () => void {
  const old = desk.get().list;
  const gone = old.find((e) => e.id === id);
  change(old.filter((e) => e.id !== id));
  return () => gone && change([...desk.get().list.filter((e) => e.id !== id), gone]);
}
export const runClock = (id: string) => edit(id, (e) => ({ began: true, ends: Date.now() + e.left * 1000 }));
// Someone who closed the laptop and came back tomorrow didn't write all night.
const stopped = (e: Essay): Partial<Essay> => {
  if (!e.ends) return {};
  const now = Date.now();
  return { ends: 0, left: Math.ceil((e.ends - (e.edited && now - e.edited > 30 * 60_000 ? e.edited : now)) / 1000) };
};
export const stopClock = (id: string) => edit(id, stopped);
export const finish = (id: string) => edit(id, (e) => ({ ...stopped(e), done: Date.now() }));
export const ringBell = (id: string) => edit(id, (e) => ({ parts: e.parts.map((p) => (p.bell < 0 ? { ...p, bell: countWords(p.text) } : p)) }));

export function asText(e: Essay): string {
  return e.parts.map((p) => `Task ${p.id}\n${p.topic ? `Question: ${p.topic}\n` : ""}\n${p.text.trim()}\n\n(${countWords(p.text)} words)`).join("\n\n\n");
}
