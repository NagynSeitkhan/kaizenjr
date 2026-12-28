// How you arranged the boxes on Today. The list goes from top to bottom and every box has
// a side. A wide one closes the two columns above it, and new ones start under it. A phone
// has one column, so it keeps its own order.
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
  cookie: "Fortune cookie",
  pixel: "Today’s pixel",
  qc: "QC department",
  space: "Space",
  desk: "Earthquake desk",
} as const;
export type BoxId = keyof typeof BOXES;
export interface Place {
  id: BoxId;
  col: 0 | 1;
  wide?: true;
  high?: number; // pixels, on a computer. Without it as high as what's inside.
  off?: true;
}
export interface Layout {
  v: 1;
  split: number; // the left column, in percent
  list: Place[];
  phone: BoxId[];
}
export const FIXED: BoxId = "today"; // the pet lives in it, so it can't be hidden
export const NARROW = 34;
export const LOW = 140;
export const HIGH = 1400;
export const START: Layout = {
  v: 1,
  split: 50,
  list: [...(["today", "qc", "walk", "space", "apps", "music", "chat", "speak", "goals"] as const).map((id) => ({ id, col: 0 as const })), ...(["next", "pixel", "cookie", "word", "glow", "desk"] as const).map((id) => ({ id, col: 1 as const }))],
  phone: ["today", "qc", "pixel", "walk", "space", "apps", "music", "chat", "speak", "goals", "glow", "word", "next", "cookie", "desk"],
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
export function readLayout(x: unknown): Layout {
  const s = (x && typeof x === "object" ? x : {}) as Partial<Record<keyof Layout, unknown>>;
  const isId = (id: unknown): id is BoxId => typeof id === "string" && Object.hasOwn(BOXES, id);
  const once = new Set<string>();
  const list = (Array.isArray(s.list) ? s.list : [])
    .filter((p) => isId(p?.id) && !once.has(p.id) && once.add(p.id))
    .map((p): Place => ({ id: p.id, col: p.col === 1 ? 1 : 0, ...(p.wide ? { wide: true as const } : {}), ...(Number.isFinite(p.high) ? { high: within(p.high, LOW, HIGH) } : {}), ...(p.off && p.id !== FIXED ? { off: true as const } : {}) }));
  const phone = [...new Set((Array.isArray(s.phone) ? s.phone : []).filter(isId))];
  return { v: 1, split: Number.isFinite(s.split) ? within(s.split as number, NARROW, 100 - NARROW) : START.split, list: complete(list, START.list, (p) => p.id), phone: complete(phone, START.phone, (id) => id) };
}

export type Band = { wide: Place } | { cols: [Place[], Place[]] };
export function bandsOf(list: Place[]): Band[] {
  const bands: Band[] = [];
  for (const p of list) {
    if (p.wide) {
      bands.push({ wide: p });
      continue;
    }
    let last = bands.at(-1);
    if (!last || "wide" in last) bands.push((last = { cols: [[], []] }));
    last.cols[p.col].push(p);
  }
  return bands;
}

export interface Spot {
  by: BoxId | null; // next to this one
  after: boolean;
  col: 0 | 1;
}
type Edit = (l: Layout) => Layout;
const change = (id: BoxId, more: Partial<Place>): Edit => (l) => ({ ...l, list: l.list.map((p) => (p.id === id ? { ...p, ...more } : p)) });
export const show = (id: BoxId, on: boolean) => change(id, { off: on ? undefined : true });
export const setHigh = (id: BoxId, high: number | undefined) => change(id, { high });
export const setSplit = (split: number): Edit => (l) => ({ ...l, split: within(split, NARROW, 100 - NARROW) });
export const narrow = (id: BoxId, col: 0 | 1) => change(id, { wide: undefined, col });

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
