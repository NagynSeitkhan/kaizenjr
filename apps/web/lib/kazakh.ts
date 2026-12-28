import { WORDS, type Word } from "@/lib/kazakh-words";

// One Kazakh word a day with its Korean twin. Someone in the squad uses it in a sentence,
// and you decide if it can be true. Words you missed come back sooner.
export const KAZAKH = "kazakh"; // its row in FunSave
const BY_ID = new Map(WORDS.map((w) => [w.id, w]));
export const wordOf = (id: string) => BY_ID.get(id)!;

export interface Met {
  day: string; // when you met it
  last: string; // your last answer
  due: string; // when it comes back
  run: number; // right answers in a row
}
export interface KazakhSave {
  v: 1;
  words: Record<string, Met>;
  odd: string[]; // you said these sound wrong, so they stay away until they're fixed
}
const isDay = (d: unknown): d is string => typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d);
export function readKazakh(x: unknown): KazakhSave {
  const s = (x && typeof x === "object" ? x : {}) as Partial<KazakhSave>;
  const words = Object.entries(s.words && typeof s.words === "object" ? s.words : {}).filter(([id, m]) => BY_ID.has(id) && isDay(m?.day) && isDay(m.due));
  return {
    v: 1,
    words: Object.fromEntries(words.map(([id, m]) => [id, { day: m.day, last: isDay(m.last) ? m.last : m.day, due: m.due, run: Number.isInteger(m.run) && m.run > 0 ? m.run : 0 }])),
    odd: [...new Set((Array.isArray(s.odd) ? s.odd : []).filter((id) => BY_ID.has(id)))],
  };
}

const later = (day: string, n: number) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
const WAIT = [1, 3, 8, 21, 60]; // days until it comes back, after so many right answers
const REVIEWS = 2; // at most this many old ones a day, so it stays small
export const met = (id: string, right: boolean, day: string) => (s: KazakhSave): KazakhSave => {
  const old = s.words[id];
  const run = right ? (old?.run ?? 0) + 1 : 0;
  return { ...s, words: { ...s.words, [id]: { day: old?.day ?? day, last: day, run, due: later(day, WAIT[Math.min(run, WAIT.length - 1)]) } } };
};
export const oddOne = (id: string, odd: boolean) => (s: KazakhSave): KazakhSave => ({ ...s, odd: odd ? [...new Set([...s.odd, id])] : s.odd.filter((x) => x !== id) });

// What's left for today: a new word, then the old ones that are due.
export function todo(s: KazakhSave, day: string, more = false): string[] {
  const fine = WORDS.filter((w) => !s.odd.includes(w.id));
  const next = fine.find((w) => !s.words[w.id]);
  const had = Object.values(s.words).some((m) => m.day === day);
  const reviewed = Object.values(s.words).filter((m) => m.last === day && m.day !== day).length;
  const due = fine.filter((w) => s.words[w.id] && s.words[w.id].due <= day).sort((a, b) => (s.words[a.id].due < s.words[b.id].due ? -1 : 1));
  return [...(next && (!had || more) ? [next.id] : []), ...due.slice(0, Math.max(0, REVIEWS - reviewed)).map((w) => w.id)];
}
export const todays = (s: KazakhSave, day: string) => WORDS.filter((w) => s.words[w.id]?.day === day).at(-1) ?? null;
export const mine = (s: KazakhSave) => WORDS.filter((w) => s.words[w.id] && !s.odd.includes(w.id)).sort((a, b) => (s.words[a.id].day < s.words[b.id].day ? 1 : s.words[a.id].day > s.words[b.id].day ? -1 : 0));

// The same on every device: does she say the true or the silly one, and who is it?
export function sayOf(w: Word, day: string): { true: boolean; by: number } {
  let h = 7;
  for (const c of w.id + day) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  h = (h ^ (h >>> 13)) >>> 0;
  return { true: h % 5 < 2, by: (h >>> 4) % 6 };
}
// A sentence in three parts, with the ending that works the same in both languages in the middle.
export function around(text: string, piece: string | undefined): [string, string, string] {
  const at = piece ? text.indexOf(piece) : -1;
  return at < 0 ? [text, "", ""] : [text.slice(0, at), piece!, text.slice(at + piece!.length)];
}
