// The screenshot graveyard. The iPhone says "a screenshot" and nothing else: no picture, no
// text. Every week becomes one plot, and you decide what happens to it.
export const SHOTS = "shots"; // its row in FunSave
export type Fate = "keep" | "bury" | "seen"; // will look, never will, really looked
export interface Shots {
  v: 1;
  days: Record<string, number>;
  weeks: Record<string, { is: Fate; on: string }>; // by its Monday
}
const isDay = (d: unknown): d is string => typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d);
const FATES = ["keep", "bury", "seen"];
export function readShots(x: unknown): Shots {
  const s = (x && typeof x === "object" ? x : {}) as Partial<Shots>;
  const list = (o: unknown) => Object.entries((o && typeof o === "object" ? o : {}) as Record<string, never>).filter(([d]) => isDay(d));
  return {
    v: 1,
    days: Object.fromEntries(list(s.days).filter(([, n]) => Number.isInteger(n) && n > 0).map(([d, n]) => [d, Math.min(9999, n)])),
    weeks: Object.fromEntries(list(s.weeks).filter(([, w]: [string, { is: Fate; on: string }]) => FATES.includes(w?.is) && isDay(w.on)).map(([d, w]: [string, { is: Fate; on: string }]) => [d, { is: w.is, on: w.on }])),
  };
}
const move = (day: string, n: number) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
export const mondayOf = (day: string) => move(day, -((new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7));
export const shot = (day: string) => (s: Shots): Shots => ({ ...s, days: { ...s.days, [day]: (s.days[day] ?? 0) + 1 } });
export const decide = (week: string, is: Fate, on: string) => (s: Shots): Shots => ({ ...s, weeks: { ...s.weeks, [week]: { is, on } } });
export const undecide = (week: string) => (s: Shots): Shots => {
  const { [week]: _, ...weeks } = s.weeks;
  return { ...s, weeks };
};

export interface Plot {
  week: string;
  n: number;
  is: Fate | null;
  over: boolean; // the week has ended
  again: boolean; // you said you'd look, and that was a month ago
}
const MONTH = 28;
export function plots(s: Shots, today: string): Plot[] {
  const sums = new Map<string, number>();
  for (const [d, n] of Object.entries(s.days)) sums.set(mondayOf(d), (sums.get(mondayOf(d)) ?? 0) + n);
  const now = mondayOf(today);
  return [...sums].sort(([a], [b]) => (a < b ? 1 : -1)).map(([week, n]) => {
    const w = s.weeks[week];
    return { week, n, is: w?.is ?? null, over: week < now, again: w?.is === "keep" && move(w.on, MONTH) <= today };
  });
}
const FEW = 3; // two screenshots in a week don't need a funeral
// The one Bun asks about: a finished week first, then an old promise.
export const asking = (all: Plot[]) => all.find((p) => p.over && !p.is && p.n >= FEW) ?? all.find((p) => p.again) ?? null;
export const buried = (all: Plot[]) => all.filter((p) => p.is === "bury").reduce((n, p) => n + p.n, 0);

const pick = <T,>(list: T[], key: string) => list[[...key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % list.length];
const shots = (n: number) => `${n} screenshot${n === 1 ? "" : "s"}`;
const ASKS = ["{n} last week. tell me honestly. will you ever look at them again", "i counted {n}. i brought a shovel. will you look at them again", "{n}. one of them is a recipe, i can feel it. are you going to cook it", "you saved {n}. from what. will you look at them again"];
const AGAIN = ["a month ago you said you’d look at these {n}. did you", "remember the {n} you promised to look at. they remember you. did you look"];
export const question = (p: Plot) => pick(p.again ? AGAIN : ASKS, p.week).replace("{n}", shots(p.n));
const STONES = ["They were going to be useful.", "“I’ll need this later.”", "Never zoomed in on again.", "Blurry, but loved.", "Somebody should have sent them to a friend.", "Survived by the camera roll.", "They knew the wifi password.", "A recipe, a meme and a map. Gone."];
// In turns, so two stones next to each other don't say the same.
export const epitaph = (p: Plot) => STONES[Math.floor(Date.parse(p.week) / (7 * 864e5)) % STONES.length];
export const heardShot = (s: Shots, day: string) => `${shots(s.days[day] ?? 0)} today. Bun wrote it down.`;
