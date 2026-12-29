// The good things jar. One nice thing becomes a folded star in a pixel jar, and on a bad
// day you shake it and an old one falls out. Nobody counts the days you skipped.
export const JAR = "jar"; // its row in FunSave
export const LONG = 200;
export const A_DAY = 3; // so it stays a small thing
const MOST = 4000;

export interface Good {
  id: string;
  day: string;
  text: string;
}
export interface JarSave {
  v: 1;
  list: Good[]; // oldest first
}
const isDay = (d: unknown): d is string => typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d);
const tidy = (text: string) => text.replace(/\s+/g, " ").trim().slice(0, LONG);
const inOrder = (list: Good[]) => list.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.id < b.id ? -1 : 1));
export function readJar(x: unknown): JarSave {
  const s = (x && typeof x === "object" ? x : {}) as Partial<JarSave>;
  const once = new Set<string>();
  return {
    v: 1,
    list: inOrder(
      (Array.isArray(s.list) ? s.list : [])
        .filter((g) => g && typeof g.id === "string" && isDay(g.day) && typeof g.text === "string" && tidy(g.text) && !once.has(g.id) && once.add(g.id))
        .map((g) => ({ id: g.id, day: g.day, text: tidy(g.text) }))
    ).slice(-MOST),
  };
}
export const good = (text: string, day: string, now = Date.now()): Good | null => (tidy(text) ? { id: `${now.toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`, day, text: tidy(text) } : null);
export const dropIn = (g: Good) => (s: JarSave): JarSave => (s.list.some((x) => x.id === g.id) ? s : { ...s, list: inOrder([...s.list, g]) });
export const takeOut = (id: string) => (s: JarSave): JarSave => ({ ...s, list: s.list.filter((g) => g.id !== id) });

// What falls out: an old one if there is one, and not the same as the last few times.
export function shake(s: JarSave, day: string, lately: string[], luck = Math.random()): Good | null {
  const old = s.list.filter((g) => g.day < day);
  const from = old.length ? old : s.list;
  const fresh = from.filter((g) => !lately.slice(-Math.min(6, from.length - 1) || Infinity).includes(g.id));
  const list = fresh.length ? fresh : from;
  return list[Math.floor(luck * list.length)] ?? null;
}

/* ---------- The jar ---------- */
export const WIDE = 9; // stars next to each other
export const FULL = WIDE * 9; // then a new jar starts
export const jarsOf = (n: number) => Math.max(1, Math.ceil(n / FULL));
export const COLORS = ["#ff4f9e", "#ffd45c", "#8fd3ff", "#c3aaf5", "#74cc8b", "#ff9a4d", "#ff9cc8"];
const mix = (id: string) => {
  let h = 7;
  for (const c of id) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0;
  return (h ^ (h >>> 13)) >>> 0;
};
export interface Star {
  x: number;
  y: number;
  color: string;
}
// Where star number i lies, in a jar that's 60 wide inside and has its floor at 0.
// Every second row is moved a little, like things that really fell on each other.
export function starAt(id: string, i: number): Star {
  const h = mix(id);
  const row = Math.floor(i / WIDE);
  // Not from left to right: 0, 5, 1, 6, 2 and so on.
  const place = ((i % WIDE) * 5) % WIDE;
  return { x: Math.min(53, Math.max(0, place * 6.4 + (row % 2 ? 2 : 0) + (h % 2))), y: row * 5 + ((h >>> 3) % 2), color: COLORS[(h >>> 5) % COLORS.length] };
}

// So the empty line isn't scary.
export const IDEAS = ["The bus came right away", "Someone laughed at my joke", "The food was really good", "I slept until I wasn’t tired", "A song I forgot came on", "The sky was pink", "I finished the thing I was avoiding", "A friend wrote first", "Warm socks", "Nobody took the window seat", "I found money in my coat", "The coffee was perfect", "A dog looked at me"];
export const ideaOf = (day: string) => IDEAS[mix(day) % IDEAS.length];
// Who brings it to you. Kind, because you may be shaking it on a bad day.
export const BRINGS = ["I kept this one safe for you.", "LOOK WHAT I FOUND. THIS HAPPENED TO YOU.", "This one looked good on you.", "This one is my favorite. Don’t tell the others.", "It’s in the records, so it really happened.", "It was stuck to my paw. It’s yours."];
export const bringer = (id: string) => mix(id) % BRINGS.length;
