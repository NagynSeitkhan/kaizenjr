// Buy it or sleep on it: something you want waits here for a week, and then Bun asks if you
// still want it. He jokes about the thing and never about how much it is, and nobody says what
// you should do. No server code in here.
import type { Kind } from "@/lib/spending";
import { moveDay } from "@/lib/walk";

export const WANTS = "wants"; // its row in FunSave
export const NIGHTS = 7;
const MOST = 500;

export interface Want {
  id: string;
  name: string;
  price: number; // in tenge
  was?: string; // "20 USD", when it wasn't in tenge
  day: string;
  until: string;
  is?: "bought" | "skipped";
  on?: string;
}
export interface Wants {
  v: 1;
  list: Want[]; // oldest first
}
const isDay = (d: unknown): d is string => typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d);
export function readWants(x: unknown): Wants {
  const s = (x && typeof x === "object" ? x : {}) as Partial<Wants>;
  const once = new Set<string>();
  return {
    v: 1,
    list: (Array.isArray(s.list) ? s.list : [])
      .filter((w) => w && typeof w.id === "string" && typeof w.name === "string" && w.name && Number.isFinite(w.price) && w.price > 0 && isDay(w.day) && isDay(w.until) && !once.has(w.id) && once.add(w.id))
      .map((w) => ({ id: w.id, name: w.name.slice(0, 60), price: Math.round(w.price), ...(typeof w.was === "string" && w.was ? { was: w.was.slice(0, 30) } : {}), day: w.day, until: w.until, ...((w.is === "bought" || w.is === "skipped") && isDay(w.on) ? { is: w.is, on: w.on } : {}) }))
      .slice(-MOST),
  };
}
export const newWant = (name: string, price: number, day: string, was?: string, now = Date.now()): Want => ({ id: `w${now.toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`, name, price: Math.max(1, Math.round(price)), ...(was ? { was } : {}), day, until: moveDay(day, NIGHTS) });
export const addWant = (w: Want) => (s: Wants): Wants => (s.list.some((x) => x.id === w.id) ? s : { ...s, list: [...s.list, w] });
export const dropWant = (id: string) => (s: Wants): Wants => ({ ...s, list: s.list.filter((w) => w.id !== id) });
// Puts one the way it was, for Undo.
export const setWant = (w: Want) => (s: Wants): Wants => ({ ...s, list: s.list.map((x) => (x.id === w.id ? w : x)) });
export const decide = (id: string, is: "bought" | "skipped", day: string) => (s: Wants): Wants => ({ ...s, list: s.list.map((w) => (w.id === id ? { ...w, is, on: day } : w)) });
export const oneMoreWeek = (id: string, day: string) => (s: Wants): Wants => ({ ...s, list: s.list.map((w) => (w.id === id ? { ...w, until: moveDay(day, NIGHTS) } : w)) });

export const waiting = (s: Wants) => s.list.filter((w) => !w.is).sort((a, b) => (a.until < b.until ? -1 : a.until > b.until ? 1 : 0));
export const ready = (s: Wants, day: string) => waiting(s).filter((w) => w.until <= day);
export const decided = (s: Wants) => s.list.filter((w) => w.is).sort((a, b) => (a.on! < b.on! ? 1 : a.on! > b.on! ? -1 : 0));
export const notSpent = (s: Wants) => s.list.reduce((n, w) => n + (w.is === "skipped" ? w.price : 0), 0);
export const nightsLeft = (w: Want, day: string) => Math.max(0, Math.round((Date.parse(w.until) - Date.parse(day)) / (24 * 60 * 60 * 1000)));

/* ---------- What Bun says ---------- */
const pick = <T,>(list: T[], by: string): T => list[[...by].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % list.length];
const ADDED = ["i put it in my cheek. it’s safe there", "ok. nobody touch it. especially me", "it’s sleeping now. shhh", "i wrote it down. with a carrot"];
const ASKS = ["seven nights. i thought about it too. do you still want it", "it’s awake. it’s looking at you. do you still want it", "i kept it warm for a week. what now", "the week is over. i can’t feel my cheek. do you still want it"];
const BY_KIND: Partial<Record<Kind, string>> = { shopping: "does it have pockets. it’s important", food: "you waited a week for FOOD? you’re stronger than me", coffee: "it’s cold by now", beauty: "you already shine. but do you still want it", fun: "is it still fun after seven sleeps", study: "will you open it. be honest. i’m only a bunny" };
export const added = (w: Want) => pick(ADDED, w.id);
export const question = (w: Want, kind: Kind) => (BY_KIND[kind] && w.id.charCodeAt(w.id.length - 1) % 2 ? BY_KIND[kind]! : pick(ASKS, w.id));
export const GONE = ["bye, thing. it had a good week", "ok. i’ll tell it gently", "it’s free now. it lives on a farm"];
export const KEPT = ["seven nights and you still want it. that’s love", "good. i was getting attached", "yay. can i have the box"];
export const answered = (w: Want, is: "bought" | "skipped") => pick(is === "bought" ? KEPT : GONE, w.id);
