import { dayNumber } from "@/lib/chat";
import { GROUPS } from "@/lib/parties";
import { ART } from "@/lib/puzzle-art";

// One small puzzle a day, the same on all devices. One day you guess an idol from the six
// favourite groups, the next day you uncover a picture. The squad plays too.
export const PUZZLE = "puzzle"; // its row in FunSave
export const TRIES = 5;
export const SIZE = 10;

export interface Idol {
  name: string;
  group: string;
  debut: number;
  born: string; // 05-26
}
export const IDOLS: Idol[] = GROUPS.flatMap((g) => g.members.map(([name, born]) => ({ name, group: g.name, debut: Number(g.debut.slice(0, 4)), born })));
export const idolOf = (name: string) => IDOLS.find((i) => i.name === name);
export const artOf = (id: string) => ART.find((a) => a.id === id);

export type Turn =
  | { k: "idol"; is: string; tries: string[]; done?: true } // done: found, or out of tries
  | { k: "pixel"; is: string; cells?: string; miss: number; done?: true };
export interface PuzzleSave {
  v: 1;
  days: Record<string, Turn>;
}

/* ---------- What it is today ---------- */
const hash = (text: string) => {
  let h = 7;
  for (const c of text) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  return (h ^ (h >>> 13)) >>> 0;
};
// All of them in a mixed order, and then again, so the same one is always far away.
const nth = (list: string[], n: number) => [...list].sort((a, b) => hash(a) - hash(b))[n % list.length];
export function todays(day: string): Turn {
  const n = dayNumber(day);
  return n % 2 ? { k: "pixel", is: nth(ART.map((a) => a.id), (n - 1) / 2), miss: 0 } : { k: "idol", is: nth(IDOLS.map((i) => i.name), n / 2), tries: [] };
}
export const turnOf = (s: PuzzleSave, day: string): Turn => s.days[day] ?? todays(day);
export const found = (t: Turn) => (t.k === "idol" ? t.tries.at(-1) === t.is : !!t.done);

const isDay = (d: string) => /^\d{4}-\d\d-\d\d$/.test(d);
export function readPuzzle(x: unknown): PuzzleSave {
  const s = (x && typeof x === "object" ? x : {}) as Partial<PuzzleSave>;
  const days: Record<string, Turn> = {};
  for (const [day, t] of Object.entries(s.days && typeof s.days === "object" ? s.days : {})) {
    if (!isDay(day) || !t) continue;
    if (t.k === "idol" && idolOf(t.is)) {
      const tries = [...new Set((Array.isArray(t.tries) ? t.tries : []).filter((n) => idolOf(n)))].slice(0, TRIES);
      days[day] = { k: "idol", is: t.is, tries, ...(tries.includes(t.is) || tries.length === TRIES ? { done: true as const } : {}) };
    } else if (t.k === "pixel" && artOf(t.is)) {
      const cells = typeof t.cells === "string" && /^[.#x!]{100}$/.test(t.cells) ? t.cells : undefined;
      days[day] = t.done ? { k: "pixel", is: t.is, miss: Number.isInteger(t.miss) && t.miss > 0 ? Math.min(t.miss, 100) : 0, done: true } : { k: "pixel", is: t.is, miss: cells ? missed(cells) : 0, ...(cells ? { cells } : {}) };
    }
  }
  return { v: 1, days };
}

/* ---------- Guess the idol ---------- */
export const guess = (day: string, name: string) => (s: PuzzleSave): PuzzleSave => {
  const t = turnOf(s, day);
  if (t.k !== "idol" || t.done || t.tries.includes(name)) return s;
  return readPuzzle({ ...s, days: { ...s.days, [day]: { ...t, tries: [...t.tries, name] } } });
};
export const dateOf = (born: string) => new Date(`2024-${born}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric" });
export interface Hint {
  about: string;
  hit: boolean;
  text: string;
}
export function hints(name: string, answer: string): Hint[] {
  const [a, b] = [idolOf(name)!, idolOf(answer)!];
  const letters = (n: number) => `${n} letters`;
  return [
    { about: "Group", hit: a.group === b.group, text: a.group === b.group ? a.group : `Not ${a.group}` },
    { about: "Debut", hit: a.debut === b.debut, text: a.debut === b.debut ? `${a.debut}` : `${b.debut > a.debut ? "After" : "Before"} ${a.debut}` },
    { about: "Birthday", hit: a.born === b.born, text: a.born === b.born ? dateOf(a.born) : `${b.born > a.born ? "After" : "Before"} ${dateOf(a.born)}` },
    { about: "Name", hit: a.name.length === b.name.length, text: a.name.length === b.name.length ? letters(a.name.length) : `${b.name.length > a.name.length ? "More" : "Fewer"} than ${letters(a.name.length)}` },
  ];
}

/* ---------- The picture ---------- */
// "." not known, "#" uncovered, "x" your cross, "!" it was empty after all.
export const EMPTY = ".".repeat(SIZE * SIZE);
export const missed = (cells: string) => cells.split("!").length - 1;
export const isOn = (id: string, i: number) => artOf(id)!.rows[Math.floor(i / SIZE)][i % SIZE] !== ".";
export const press = (id: string, cells: string, i: number, how: "fill" | "cross" | "clear"): string => {
  const now = cells[i];
  const next = how === "fill" ? (now === "." ? (isOn(id, i) ? "#" : "!") : now) : how === "cross" ? (now === "." ? "x" : now) : now === "x" ? "." : now;
  return next === now ? cells : cells.slice(0, i) + next + cells.slice(i + 1);
};
export const solved = (id: string, cells: string) => [...cells].every((c, i) => c === "#" || !isOn(id, i));
// What was uncovered on another device stays uncovered.
export const together = (a: string, b: string) => [...a].map((c, i) => (c === "#" || c === "!" ? c : b[i] === "#" || b[i] === "!" ? b[i] : c)).join("");
export const painted = (day: string, id: string, mine: string) => (s: PuzzleSave): PuzzleSave => {
  const t = turnOf(s, day);
  if (t.k !== "pixel" || t.is !== id || t.done) return s;
  const cells = together(mine, t.cells ?? EMPTY);
  const next: Turn = solved(id, cells) ? { k: "pixel", is: id, miss: missed(cells), done: true } : { k: "pixel", is: id, miss: missed(cells), cells };
  return { ...s, days: { ...s.days, [day]: next } };
};
const runs = (line: boolean[]) => line.map((on) => (on ? "1" : "0")).join("").split(/0+/).filter(Boolean).map((r) => r.length);
export function clues(id: string): { rows: number[][]; cols: number[][] } {
  const g = artOf(id)!.rows.map((r) => [...r].map((c) => c !== "."));
  return { rows: g.map(runs), cols: g[0].map((_, x) => runs(g.map((r) => r[x]))) };
}
export const lineDone = (id: string, cells: string, at: number, col: boolean) => Array.from({ length: SIZE }, (_, j) => (col ? j * SIZE + at : at * SIZE + j)).every((i) => cells[i] === "#" || !isOn(id, i));

/* ---------- The squad plays too ---------- */
// How often each of them needs 1, 2, 3, 4 or 5 tries, or never finds out. And 0 to 6 mistakes.
const AT_IDOLS = [[2, 20, 40, 25, 10, 3], [6, 14, 20, 22, 18, 20], [4, 30, 40, 18, 6, 2], [2, 16, 38, 28, 12, 4], [1, 14, 40, 32, 11, 2], [5, 10, 20, 25, 20, 20]];
const AT_PIXELS = [[40, 30, 15, 8, 4, 2, 1], [5, 10, 15, 20, 20, 15, 15], [15, 25, 25, 15, 10, 6, 4], [20, 30, 25, 12, 8, 3, 2], [50, 30, 12, 5, 2, 1, 0], [10, 15, 20, 20, 15, 10, 10]];
export function scoreOf(t: Turn, n: number, day: string): number {
  if (t.k === "pixel" && n === 5 && (t.is === "carrot" || t.is === "bunny")) return 0; // an expert
  const odds = (t.k === "idol" ? AT_IDOLS : AT_PIXELS)[n % 6];
  let luck = hash(`${day} plays ${n}`) % odds.reduce((a, b) => a + b, 0);
  const at = odds.findIndex((o) => (luck -= o) < 0);
  return t.k === "idol" ? at + 1 : at; // tries, where 6 is "never found out", or mistakes
}
export const mineOf = (t: Turn) => (t.k === "pixel" ? t.miss : found(t) ? t.tries.length : TRIES + 1);
export const pointsOf = (t: Turn, score: number) => (t.k === "idol" ? Math.max(0, TRIES + 1 - score) : Math.max(0, 5 - score));
export const scoreText = (t: Turn, score: number) => (t.k === "idol" ? (score > TRIES ? "Didn’t find out" : `${score} ${score === 1 ? "try" : "tries"}`) : score === 0 ? "No mistakes" : `${score} ${score === 1 ? "mistake" : "mistakes"}`);

const move = (day: string, n: number) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
export const YOU = -1;
// Only the days you played count, so a day off costs nothing.
export function week(s: PuzzleSave, day: string, members: number[]): { n: number; points: number }[] {
  const monday = move(day, -((new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7));
  const played = Array.from({ length: 7 }, (_, i) => move(monday, i)).filter((d) => d <= day && s.days[d]?.done);
  return [YOU, ...members].map((n) => ({ n, points: played.reduce((sum, d) => sum + pointsOf(s.days[d], n === YOU ? mineOf(s.days[d]) : scoreOf(s.days[d], n, d)), 0) })).sort((a, b) => b.points - a.points || a.n - b.n);
}
export function inARow(s: PuzzleSave, day: string): number {
  let at = s.days[day]?.done ? day : move(day, -1);
  let n = 0;
  for (; s.days[at]?.done; at = move(at, -1)) n++;
  return n;
}
export const pictures = (s: PuzzleSave) => {
  const ids = Object.entries(s.days).sort(([a], [b]) => (a < b ? 1 : -1)).flatMap(([, t]) => (t.k === "pixel" && t.done ? [t.is] : []));
  return [...new Set(ids)].map((id) => artOf(id)!);
};

// Sunny is a sore loser and a worse winner.
const SUNNY = {
  lost: ["THE PUZZLE WAS BROKEN. I WANT A RECOUNT", "I LET YOU WIN. IT’S CALLED BEING NICE", "MY FINGER SLIPPED. EVERY TIME", "THIS GAME IS FOR BABIES. SAME TIME TOMORROW?", "I WASN’T EVEN TRYING. I WAS TRYING A LITTLE", "I’M NOT CRYING. IT’S THE PIXELS", "REMATCH. RIGHT NOW. OKAY, TOMORROW. BUT REMATCH"],
  tie: ["A TIE MEANS I WON. LOOK IT UP", "SAME SCORE. BUT MINE HAD MORE STYLE", "YOU COPIED ME. I SAW YOU LOOKING"],
  won: ["I WON. I’M PRINTING THIS AND PUTTING IT ON THE FRIDGE", "DID YOU SEE THAT. DID EVERYONE SEE THAT", "NO AUTOGRAPHS PLEASE. OKAY, ONE", "I’M HUMBLE ABOUT IT. THE MOST HUMBLE. EVER"],
};
export function sunnySays(t: Turn, sunny: number, day: string): string {
  const mine = mineOf(t);
  const lines = SUNNY[sunny > mine ? "lost" : sunny < mine ? "won" : "tie"];
  return lines[hash(`${day} sunny`) % lines.length];
}
