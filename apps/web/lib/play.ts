import { dayNumber } from "@/lib/chat";
import { itemOf, ITEMS } from "@/lib/room";

// The games: the claw machine, word karaoke and the lightsticks. No database in
// here, the browser uses it too.
export const PLAY = "play"; // its row in FunSave
export const TRIES = 3; // for one coin, or until you catch something

export interface PlaySave {
  v: 1;
  used: number; // coins
  tries: number; // left from the last coin
  plush: { id: string; day: string }[];
  karaoke: { best: number; day: string; days: string[] }; // the first round of a day is a coin
  sticks: Record<string, { score: number; day: string }>; // best scores, by song and level
}
const isDay = (x: unknown): x is string => typeof x === "string" && /^\d{4}-\d\d-\d\d$/.test(x);
const count = (x: unknown, most = Infinity) => (Number.isInteger(x) && (x as number) > 0 ? Math.min(x as number, most) : 0);
export function readPlay(x: unknown): PlaySave {
  const s = (x ?? {}) as Partial<PlaySave>;
  const seen = new Set<string>();
  return {
    v: 1,
    used: count(s.used),
    tries: count(s.tries, TRIES),
    plush: (Array.isArray(s.plush) ? s.plush : []).filter((p) => p && itemOf(p.id)?.prize && isDay(p.day) && !seen.has(p.id) && seen.add(p.id)).map(({ id, day }) => ({ id, day })),
    karaoke: { best: count(s.karaoke?.best), day: isDay(s.karaoke?.day) ? s.karaoke.day : "", days: [...new Set((Array.isArray(s.karaoke?.days) ? s.karaoke.days : []).filter(isDay))] },
    sticks: Object.fromEntries(
      Object.entries(s.sticks && typeof s.sticks === "object" ? s.sticks : {})
        .filter(([k, r]) => /^\d-(chill|full)$/.test(k) && r && count(r.score) && isDay(r.day))
        .map(([k, r]) => [k, { score: r.score, day: r.day }])
    ),
  };
}

/* ---------- Coins ---------- */
// One to start with, one for every full day, mission and day with karaoke.
export const coinsOf = (s: PlaySave, earned: number) => Math.max(0, 1 + earned + s.karaoke.days.length - s.used);
export const insert = (earned: number) => (s: PlaySave): PlaySave => (s.tries || !coinsOf(s, earned) ? s : { ...s, used: s.used + 1, tries: TRIES });
export const grab = (s: PlaySave): PlaySave => ({ ...s, tries: Math.max(0, s.tries - 1) });
export const caught = (id: string, day: string) => (s: PlaySave): PlaySave => ({ ...s, tries: 0, plush: s.plush.some((p) => p.id === id) ? s.plush : [...s.plush, { id, day }] });

/* ---------- What's in the machine ---------- */
export const GOLD = "plush-gold";
export const PLUSHIES = ITEMS.filter((i) => i.prize).map((i) => i.id);
const ROOM_FOR = 5;
// The golden one visits every third day, or when there's not much else left.
export const goldDay = (day: string) => dayNumber(day) % 3 === 0;
export function inMachine(s: PlaySave, day: string): string[] {
  const left = PLUSHIES.filter((id) => !s.plush.some((p) => p.id === id));
  const usual = left.filter((id) => id !== GOLD);
  const from = usual.length ? (dayNumber(day) * 3) % usual.length : 0;
  const gold = left.includes(GOLD) && (goldDay(day) || usual.length < 3);
  const some = [...usual.slice(from), ...usual.slice(0, from)].slice(0, ROOM_FOR - (gold ? 1 : 0));
  return gold ? [...some, GOLD] : some;
}

/* ---------- Karaoke ---------- */
export const sang = (score: number, day: string) => (s: PlaySave): PlaySave => ({
  ...s,
  karaoke: { ...(score > s.karaoke.best ? { best: score, day } : { best: s.karaoke.best, day: s.karaoke.day }), days: s.karaoke.days.includes(day) ? s.karaoke.days : [...s.karaoke.days, day] },
});

/* ---------- Lightsticks ---------- */
export type Level = "chill" | "full";
export interface Note {
  at: number; // seconds
  lane: number;
}
export const MOST_POINTS = 100_000;
export const rankOf = (score: number) => (score >= 95_000 ? "S" : score >= 85_000 ? "A" : score >= 70_000 ? "B" : score >= 50_000 ? "C" : "D");
export const waved = (song: number, level: Level, score: number, day: string) => (s: PlaySave): PlaySave => {
  const key = `${song}-${level}`;
  return score > (s.sticks[key]?.score ?? 0) ? { ...s, sticks: { ...s.sticks, [key]: { score, day } } } : s;
};
// The notes to hit are the real tune of the song. High notes are on the right.
export function chart(score: { beat: number; notes: { at: number; on: boolean; bar: number; beat: number; high: number }[] }, level: Level): Note[] {
  const out: Note[] = [];
  const gap = score.beat * (level === "chill" ? 0.95 : 0.4);
  for (const n of score.notes) {
    if (level === "chill" && (!n.on || (n.bar % 16 < 4 && n.beat % 2))) continue;
    if (out.length && n.at - out[out.length - 1].at < gap) continue;
    let lane = n.high >> 1;
    // Not the same one three times in a row.
    if (out.length > 1 && out[out.length - 1].lane === lane && out[out.length - 2].lane === lane) lane = (lane + 1 + (n.bar % 3)) % 4;
    out.push({ at: n.at, lane });
    if (level === "full" && n.beat === 0 && n.bar % 2 === 0 && n.bar % 16 > 7) out.push({ at: n.at, lane: (lane + 2) % 4 });
  }
  return out;
}
