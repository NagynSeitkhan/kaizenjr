// How the parts of the front page talk to each other: the habit list (an iframe
// of the real pet page) says what the pet looks like, both lists feed the pet,
// and anything can show a short message at the bottom.
export function store<T>(start: T) {
  let value = start;
  const subs = new Set<() => void>();
  return {
    get: () => value,
    server: () => start,
    set(next: T) {
      value = next;
      subs.forEach((f) => f());
    },
    subscribe(f: () => void) {
      subs.add(f);
      return () => void subs.delete(f);
    },
  };
}

export type Item = "bow" | "stick" | "stars" | "stage" | "crown" | "wings";
export type Paint = Exclude<Item, "stage"> | "warm" | "smoke"; // warm is the hat, scarf and umbrella
// What everyone wears. "who" has what's different for one of them, and the colors you picked.
export type Wear = Partial<Record<Item | "scarf" | "mask" | "hat" | "umbrella" | "party" | "saukele" | "takiya" | "ornament", true>> & {
  who?: Record<string, Partial<Record<Item | "hat" | "saukele" | "takiya", boolean>> & { c?: Partial<Record<Paint, string>> }>;
};
export interface Outfit {
  id: string;
  name: string;
  kind: string;
  wear: Partial<Record<Item, boolean>>;
  who: NonNullable<Wear["who"]>;
}
export interface Closet {
  days: number; // full ones so far
  items: [Item, number, string][]; // what it is, how many full days it needs, and its name
  wear: Wear; // without what the weather adds
  outfits: Outfit[];
  drawn: Record<string, string>; // everyone dressed, when they aren't your own pictures
}
// Sent by tell() in public/fun/habit-pet.html.
export interface Pet {
  name: string;
  kind: string;
  mood: "thriving" | "okay" | "droopy" | "wilted";
  drawing: string; // the pet as SVG, already in its pose
  scale: number;
  droop: string;
  top: number; // where its leaves start, and how far its face is moved
  face: number;
  line: string;
  facts: string;
  title: string;
  done: number;
  total: number;
  flying: boolean;
  over: string; // what a plant wears in front of its face
  cast: { who: string; mood: string }[]; // each member of a group and how she's doing at her job
  wear: Wear;
  closet: Closet;
  rest: "" | "short" | "well"; // how the night was, for the first hours after it
  topic: string; // today's speaking topic from the plan
  asks: { who: string; face: string } | null; // whoever has the speaking job. A picture's face is in artStore
  crew: string[]; // everyone in the squad or your own picture
  faces: Record<string, string>; // the squad's, by who
  workers: Record<string, string>; // job: who has it
  bed: Bed | null; // null until there's a bedtime
}
export interface Bed {
  phase: "awake" | "yawn" | "asleep" | "morning";
  text: string;
  tucked: boolean;
  ready: boolean; // can go to sleep now
  soon: boolean; // and it's time to
}
// Your own pictures as the pet, cut out by public/fun/pet-art.js.
export interface Character {
  id: string;
  src: string;
  off?: boolean;
  c?: string; // its main color
  glow?: string; // and the color of its eyes
  eyes?: { x: number; y: number }[]; // 0 to 1 across the picture
}
export const artStore = store<Character[]>([]);
export const petStore = store<Pet | null>(null);

// What was finished on any device lately. The stamp is new after every change to the lists.
export interface News {
  stamp: number;
  done: { id: string; title: string; at: number }[];
}
export const newsStore = store<News | null>(null);
export const doneHere = new Set<string>(); // ticked on this page, so it isn't news

export interface Message {
  text: string;
  undo?: () => void;
  label?: string; // on the button, "Undo" without one
}
export const toastStore = store<Message | null>(null);
export const toast = (text: string, undo?: () => void, label?: string) => toastStore.set({ text, undo, label });

export interface Meal {
  text: string;
  left: number;
  top: number;
  last?: boolean; // the last thing for today, so there's a party
  who?: string; // whose job it was, she does a flip
}
let eat: ((meal: Meal) => void) | null = null;
let fedAt = 0;
export const lastFed = () => fedAt;
export const feed = (meal: Meal) => {
  fedAt = Date.now();
  eat?.(meal);
};
export function onFeed(f: (meal: Meal) => void) {
  eat = f;
  return () => {
    if (eat === f) eat = null;
  };
}
