import { moveDay } from "@/lib/walk";

// Which of your days were alike. Every day is a row of numbers, and two days are compared
// with Gower's similarity: how far apart they are in each number, as a part of your usual
// range, and then the average of that. No database in here, the browser uses it too.
export type Measure = "sleep" | "bed" | "steps" | "opens" | "list";
export type Day = { day: string } & Partial<Record<Measure, number>>;
export const MEASURES: Measure[] = ["sleep", "bed", "steps", "opens", "list"];
export const NAMED: Record<Measure, string> = { sleep: "Sleep", bed: "Went to bed", steps: "Steps", opens: "Instagram", list: "Daily list" };
// With few days the real range is too small, so it's never less than this.
const LEAST: Record<Measure, number> = { sleep: 180, bed: 180, steps: 6000, opens: 15, list: 60 };
export const READY = 5; // days before there are twins
const SHARED = 3; // numbers that both days must have
export const CLOSE = 95; // from here it gets a box on Today

const have = (d: Day) => MEASURES.filter((m) => d[m] !== undefined);
export const usable = (days: Day[]) => days.filter((d) => have(d).length >= SHARED);

export type Ranges = Record<Measure, { low: number; high: number; width: number }>;
// Without the 5% on each end: one crazy day would make all the others look alike.
export function rangesOf(days: Day[]): Ranges {
  return Object.fromEntries(
    MEASURES.map((m) => {
      const v = days.flatMap((d) => d[m] ?? []).sort((a, b) => a - b);
      const at = (p: number) => v[Math.round(p * (v.length - 1))] ?? 0;
      return [m, { low: v[0] ?? 0, high: v.at(-1) ?? 0, width: Math.max(LEAST[m], at(0.95) - at(0.05)) }];
    })
  ) as Ranges;
}
export function alike(a: Day, b: Day, r: Ranges): { percent: number; shared: Measure[] } | null {
  const shared = MEASURES.filter((m) => a[m] !== undefined && b[m] !== undefined);
  // One missing number is fine. More, and it's another kind of day.
  if (shared.length < Math.max(SHARED, have(a).length - 1, have(b).length - 1)) return null;
  const far = shared.reduce((sum, m) => sum + Math.min(1, Math.abs(a[m]! - b[m]!) / r[m].width), 0) / shared.length;
  return { percent: 100 * (1 - far), shared };
}
export interface Twin {
  day: string;
  percent: number;
  shared: Measure[];
}
export const round = (percent: number) => (percent < 100 ? Math.min(99, Math.round(percent)) : 100);
// The most alike ones first. When two are the same, the newer one.
export function twinsOf(days: Day[], day: string, r = rangesOf(usable(days))): Twin[] {
  const me = days.find((d) => d.day === day);
  if (!me) return [];
  return usable(days)
    .filter((d) => d.day !== day)
    .flatMap((d) => {
      const a = alike(me, d, r);
      return a ? [{ day: d.day, ...a }] : [];
    })
    .sort((a, b) => b.percent - a.percent || b.day.localeCompare(a.day));
}
export interface Records {
  usual: number; // two ordinary days of yours
  pair: { a: string; b: string; percent: number };
  lonely: { day: string; percent: number }; // the day whose best twin is the least alike
}
export function recordsOf(all: Day[]): Records | null {
  const days = usable(all).slice(-366);
  if (days.length < READY) return null;
  const r = rangesOf(days);
  const best = new Map<string, number>();
  let [sum, n] = [0, 0];
  let pair = { a: "", b: "", percent: -1 };
  days.forEach((b, i) => {
    for (const a of days.slice(0, i)) {
      const x = alike(a, b, r);
      if (!x) continue;
      sum += x.percent;
      n++;
      if (x.percent >= pair.percent) pair = { a: a.day, b: b.day, percent: x.percent };
      for (const d of [a, b]) best.set(d.day, Math.max(best.get(d.day) ?? 0, x.percent));
    }
  });
  if (!n) return null;
  const [day, percent] = [...best].reduce((a, b) => (b[1] <= a[1] ? b : a));
  return { usual: sum / n, pair, lonely: { day, percent } };
}
// For the front page: yesterday, only when it had a really close one.
export function closeTwin(days: Day[], today: string): Twin | null {
  const yesterday = moveDay(today, -1);
  if (usable(days).length < 2 * READY) return null;
  const twin = twinsOf(days, yesterday)[0];
  return twin && twin.percent >= CLOSE ? twin : null;
}

const two = (n: number) => String(n).padStart(2, "0");
export function say(m: Measure, v: number): string {
  if (m === "sleep") return [Math.floor(v / 60) && `${Math.floor(v / 60)} h`, (v % 60 || v < 60) && `${v % 60} min`].filter(Boolean).join(" ");
  if (m === "steps") return v.toLocaleString("en-US");
  if (m === "opens") return v === 0 ? "Not once" : v === 1 ? "Once" : `${v} times`;
  if (m === "list") return `${v}%`;
  const t = (v + 12 * 60) % 1440; // minutes after noon
  return `${Math.floor(t / 60) % 12 || 12}:${two(t % 60)} ${t < 720 ? "AM" : "PM"}`;
}
export const dateOf = (day: string, short = false) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: short ? "short" : "long", day: "numeric", ...(short ? {} : { weekday: "long" }) });

// What they say, by how alike the two are.
const LINES: [from: number, lines: [number, string][]][] = [
  [95, [[2, "It’s Groundhog Day, darling. Even my outfit is the same."], [4, "same day, new date. i checked twice"], [1, "THAT’S THE SAME DAY!!! DID WE TIME TRAVEL???"], [5, "so we ate the same carrots twice. nice"]]],
  [88, [[0, "so you did that again. ok. consistent."], [3, "They could wear matching sweaters, aww."], [4, "close enough. i put both on one chart"], [5, "one of them had better snacks. i remember"]]],
  [78, [[3, "Not twins, more like cousins. Still cute!"], [0, "similar. if you don’t look too closely."], [2, "Inspired by, not copied. I respect that."]]],
  [0, [[1, "NOBODY IS LIKE THIS DAY!!! IT’S A LIMITED EDITION!!!"], [2, "One of a kind. Like me."], [4, "no real match. the chart is confused and so am i"]]],
];
export function comment(percent: number, day: string): { by: number; text: string } {
  const lines = LINES.find(([from]) => round(percent) >= from)![1];
  const [by, text] = lines[Math.round(Date.parse(day) / 864e5) % lines.length];
  return { by, text };
}

// Two months that never happened, to see the page before there are enough real days.
export function madeUp(today: string): Day[] {
  let seed = 11;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const bell = () => random() + random() + random() + random() - 2;
  return Array.from({ length: 60 }, (_, i) => {
    const day = moveDay(today, i - 60);
    const lazy = [0, 6].includes(new Date(`${day}T12:00:00Z`).getUTCDay());
    return {
      day,
      sleep: Math.round((lazy ? 500 : 420) + bell() * 60),
      bed: Math.round((lazy ? 770 : 705) + bell() * 60),
      steps: Math.max(300, Math.round((lazy ? 4200 : 7400) + bell() * 2600)),
      opens: Math.max(0, Math.round((lazy ? 27 : 18) + bell() * 8)),
      list: Math.min(100, Math.max(0, Math.round((85 + bell() * 30) / 12.5) * 12.5 | 0)),
    };
  });
}
