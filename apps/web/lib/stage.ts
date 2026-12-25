// How the parts of the front page talk to each other: the habit list (an iframe
// of the real pet page) says what the pet looks like, both lists feed the pet,
// and anything can show a short message at the bottom.
function store<T>(start: T) {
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
}
// Your own pictures as the pet, cut out by public/fun/pet-art.js.
export interface Character {
  id: string;
  src: string;
  off?: boolean;
}
export const artStore = store<Character[]>([]);
export const petStore = store<Pet | null>(null);

export interface Message {
  text: string;
  undo?: () => void;
}
export const toastStore = store<Message | null>(null);
export const toast = (text: string, undo?: () => void) => toastStore.set({ text, undo });

export interface Meal {
  text: string;
  left: number;
  top: number;
  last?: boolean; // the last thing for today, so there's a party
}
let eat: ((meal: Meal) => void) | null = null;
export const feed = (meal: Meal) => eat?.(meal);
export function onFeed(f: (meal: Meal) => void) {
  eat = f;
  return () => {
    if (eat === f) eat = null;
  };
}
