// How you arranged the boxes on Today. The list goes from top to bottom and every box has
// a side. A wide one closes the columns above it, and new ones start under it. A phone has
// one column and a wide window has three, so each of them keeps its own order.
export const LAYOUT = "layout"; // its row in FunSave
export const BOXES = {
  today: "Feed the squad",
  walk: "Walk to Seoul",
  apps: "Phone time",
  music: "Now playing",
  chat: "Squad chat",
  speak: "Speaking today",
  goals: "Your 2027 goals",
  next: "Coming up",
  word: "Word of the day",
  glow: "Sentence glow-up",
  kazakh: "Kazakh word",
  cookie: "Fortune cookie",
  jar: "Good things jar",
  puzzle: "Daily puzzle",
  mood: "How was today",
  pixel: "Today’s pixel",
  qc: "QC department",
  shots: "Screenshot graveyard",
  owes: "Who owes me",
  wants: "Sleep on it",
  twin: "Twin day",
  news: "News",
  space: "Space",
  desk: "Earthquake desk",
} as const;
export type BoxId = keyof typeof BOXES;
// These aren't there every day, even when they're on.
export const SOMETIMES: Partial<Record<BoxId, string>> = {
  qc: "only after an alarm",
  shots: "only when there’s a question about your screenshots",
  owes: "only while somebody owes you",
  wants: "only when Bun asks if you still want something",
  twin: "only when yesterday was like another day",
  goals: "only at the end of a month",
  mood: "from January 1",
  pixel: "from January 1",
  speak: "until your exam",
  apps: "after your iPhone counts something",
  music: "after you connect Spotify in Settings",
};
export type Col = 0 | 1 | 2; // the last one only in a wide window
export interface Place {
  id: BoxId;
  col: Col;
  wide?: true;
  high?: number; // pixels, on a computer. Without it as high as what's inside.
  off?: true;
}
export interface Layout {
  v: 2;
  split: number; // the left column, in percent
  list: Place[];
  three?: Place[]; // in a wide window. Until you arrange it, it's made from the list
  cuts: [number, number]; // where its columns end, in percent
  phone: BoxId[];
}
export const FIXED: BoxId = "today"; // the pet lives in it, so it can't be hidden
export const NARROW = 34;
export const NARROW3 = 24;
const CUTS: Layout["cuts"] = [33.33, 66.67];
export const LOW = 140;
export const HIGH = 1400;
export const START: Layout = {
  v: 2,
  split: 50,
  cuts: CUTS,
  list: [...(["today", "qc", "shots", "owes", "wants", "twin", "walk", "space", "apps", "music", "chat", "speak", "goals"] as const).map((id) => ({ id, col: 0 as const })), ...(["next", "news", "mood", "pixel", "cookie", "jar", "puzzle", "kazakh", "word", "glow", "desk"] as const).map((id) => ({ id, col: 1 as const }))],
  phone: ["today", "qc", "shots", "owes", "wants", "twin", "mood", "pixel", "jar", "puzzle", "walk", "news", "space", "apps", "music", "chat", "speak", "goals", "kazakh", "glow", "word", "next", "cookie", "desk"],
};
export const within = (x: number, from: number, to: number) => Math.min(to, Math.max(from, Math.round(x)));

// Boxes made later than your arrangement go where they normally are.
function complete<T>(have: T[], all: T[], id: (x: T) => BoxId): T[] {
  const list = [...have];
  all.forEach((x, i) => {
    if (list.some((y) => id(y) === id(x))) return;
    const before = i ? list.findIndex((y) => id(y) === id(all[i - 1])) : -1;
    list.splice(before + 1, 0, x);
  });
  return list;
}
// About how high they are, to share them between three columns. The ones that aren't
// there most days don't count.
const USUAL: Partial<Record<BoxId, number>> = { today: 5, walk: 2, chat: 2.5, news: 6, cookie: 2.5, word: 7, glow: 2, mood: 2, puzzle: 2, qc: 0, shots: 0, owes: 0, wants: 0, twin: 0, goals: 0 };
type Here = (id: BoxId) => boolean;
const weight = (l: Place[], here: Here) => l.reduce((n, p) => n + (p.off || !here(p.id) ? 0 : (USUAL[p.id] ?? 3)), 0);
// Two columns become three: the last ones of both go to the new one.
export function spread(list: Place[], here: Here = () => true): Place[] {
  return bandsOf(list, 2).flatMap((b) => {
    if ("wide" in b) return [b.wide];
    const third = weight(b.cols.flat(), here) / 3;
    const moved = b.cols.map((col) => {
      const out: Place[] = [];
      while (col.length > 1 && col.at(-1)!.id !== FIXED && weight(col, here) - weight(col.slice(-1), here) / 2 > third) out.unshift(col.pop()!);
      return out;
    });
    return [...b.cols.flat(), ...moved.reverse().flat().map((p) => ({ ...p, col: 2 as const }))];
  });
}
// The list for this many columns, and a change to it.
export const listOf = (l: Layout, cols: number, here?: Here) => (cols === 3 ? (l.three ?? spread(l.list, here)) : l.list);
export const inThree = (f: Edit, here: Here): Edit => (l) => {
  const list = listOf(l, 3, here);
  const after = f({ ...l, list });
  return after.list === list ? { ...after, list: l.list } : { ...after, list: l.list, three: after.list };
};

export function readLayout(x: unknown): Layout {
  const s = (x && typeof x === "object" ? x : {}) as Partial<Record<keyof Layout, unknown>>;
  const isId = (id: unknown): id is BoxId => typeof id === "string" && Object.hasOwn(BOXES, id);
  const places = (list: unknown, cols: number): Place[] => {
    const once = new Set<string>();
    return (Array.isArray(list) ? list : [])
    .filter((p) => isId(p?.id) && !once.has(p.id) && once.add(p.id))
    .map((p): Place => ({ id: p.id, col: p.col === 1 || (p.col === 2 && cols > 2) ? p.col : 0, ...(p.wide ? { wide: true as const } : {}), ...(Number.isFinite(p.high) ? { high: within(p.high, LOW, HIGH) } : {}), ...(p.off && p.id !== FIXED ? { off: true as const } : {}) }));
  };
  const phone = [...new Set((Array.isArray(s.phone) ? s.phone : []).filter(isId))];
  const cuts = Array.isArray(s.cuts) && s.cuts.length === 2 && s.cuts.every(Number.isFinite) && s.cuts[0] >= NARROW3 - 1 && s.cuts[1] - s.cuts[0] >= NARROW3 - 1 && 100 - s.cuts[1] >= NARROW3 - 1 ? ([s.cuts[0], s.cuts[1]] as [number, number]) : CUTS;
  const list = complete(places(s.list, 2), START.list, (p) => p.id);
  // A box that came later is hidden or not in both.
  const three = Array.isArray(s.three) ? { three: complete(places(s.three, 3), spread(START.list), (p) => p.id) } : {};
  return { v: 2, split: Number.isFinite(s.split) ? within(s.split as number, NARROW, 100 - NARROW) : START.split, cuts, list, ...three, phone: complete(phone, START.phone, (id) => id) };
}

export type Band = { wide: Place } | { cols: Place[][] };
export function bandsOf(list: Place[], cols = 2): Band[] {
  const bands: Band[] = [];
  for (const p of list) {
    if (p.wide) {
      bands.push({ wide: p });
      continue;
    }
    let last = bands.at(-1);
    if (!last || "wide" in last) bands.push((last = { cols: Array.from({ length: cols }, () => []) }));
    last.cols[Math.min(p.col, cols - 1)].push(p);
  }
  return bands;
}

export interface Spot {
  by: BoxId | null; // next to this one
  after: boolean;
  col: Col;
}
type Edit = (l: Layout) => Layout;
const change = (id: BoxId, more: Partial<Place>): Edit => (l) => ({ ...l, list: l.list.map((p) => (p.id === id ? { ...p, ...more } : p)) });
// Hidden means hidden everywhere.
export const show = (id: BoxId, on: boolean): Edit => (l) => {
  const f = change(id, { off: on ? undefined : true });
  return { ...f(l), ...(l.three ? { three: f({ ...l, list: l.three }).list } : {}) };
};
export const setHigh = (id: BoxId, high: number | undefined) => change(id, { high });
export const setCuts = (cuts: number[]): Edit => (l) => (cuts.length === 1 ? { ...l, split: cuts[0] } : { ...l, cuts: [cuts[0], cuts[1]] });
export const cutsOf = (l: Layout, cols: number): number[] => (cols === 3 ? l.cuts : [l.split]);
export const narrow = (id: BoxId, col: Col) => change(id, { wide: undefined, col });

export const put = (id: BoxId, { by, after, col }: Spot): Edit => (l) => {
  const mine = l.list.find((p) => p.id === id);
  if (!mine) return l;
  if (!by || by === id) return change(id, { col })(l);
  const list = l.list.filter((p) => p.id !== id);
  const at = list.findIndex((p) => p.id === by);
  list.splice(at + (after ? 1 : 0), 0, { ...mine, col });
  return { ...l, list };
};
// A wide one in the middle of two columns: these stay above it, the rest go under.
export const putWide = (id: BoxId, band: BoxId[], above: BoxId[]): Edit => (l) => {
  const mine = l.list.find((p) => p.id === id);
  if (!mine) return l;
  const wide: Place = { ...mine, wide: true };
  const list = l.list.filter((p) => p.id !== id);
  const inBand = list.map((p, i) => (band.includes(p.id) ? i : -1)).filter((i) => i >= 0);
  if (!inBand.length) return change(id, { wide: true })(l);
  const [a, b] = [inBand[0], inBand[inBand.length - 1] + 1];
  const part = list.slice(a, b);
  return { ...l, list: [...list.slice(0, a), ...part.filter((p) => above.includes(p.id)), wide, ...part.filter((p) => !above.includes(p.id)), ...list.slice(b)] };
};
export const putPhone = (id: BoxId, by: BoxId, after: boolean): Edit => (l) => {
  if (by === id) return l;
  const phone = l.phone.filter((x) => x !== id);
  phone.splice(phone.indexOf(by) + (after ? 1 : 0), 0, id);
  return { ...l, phone };
};
