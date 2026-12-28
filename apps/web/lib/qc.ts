import { APPS, readApps } from "@/lib/apps";
import { hoursText, nightsOf, SLEEP } from "@/lib/nights";
import { moveDay, readWalk, STEPS } from "@/lib/walk";

// Bun's quality control: every day of yours is one sample from a line. These are real
// control charts for single measurements (individuals charts): the limits come from how
// much one day normally differs from the next, 2.66 times the average moving range on
// each side of the average. No database in here, the browser uses it too.
export const QC = "qc"; // its row in FunSave
export const QC_READS = [SLEEP, STEPS, APPS];

export const TRIAL = 5; // days before there are any limits
export const LOCKED = 20; // from here they stay, until you ask for new ones
const RUN = 8; // in a row on one side of the average
const TREND = 6; // in a row, each one higher (or lower) than the one before
const FRESH = 7; // days an alarm keeps the line stopped
const WIDTH = 2.66; // three sigmas, when sigma is the average moving range / 1.128
const D2 = 1.128;
export const FACTORY = 1.33; // the Cpk most factories want

export type What = "sleep" | "steps" | "opens";
export const WHATS: What[] = ["sleep", "steps", "opens"];
export const TITLES: Record<What, string> = { sleep: "Sleep", steps: "Steps", opens: "Instagram" };
export interface Sample {
  day: string; // for sleep the evening you went to bed
  value: number;
}
export type Samples = Record<What, Sample[]>;
export interface Line {
  today: string;
  samples: Samples;
  spec: Partial<Record<What, number>>; // at least this much, please
}

export interface QcSave {
  v: 1;
  causes: Record<string, string>; // "sleep 2026-12-28": what you say happened
  since: Partial<Record<What, string>>; // measured again from this day on
}
const isDay = (d: unknown): d is string => typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d);
const isWhat = (w: unknown): w is What => WHATS.includes(w as What);
export const LONGEST = 60;
export function readQc(x: unknown): QcSave {
  const s = (x ?? {}) as Partial<QcSave>;
  return {
    v: 1,
    causes: Object.fromEntries(
      Object.entries(s.causes ?? {}).flatMap(([k, t]) => {
        const [what, day, more] = k.split(" ");
        return isWhat(what) && isDay(day) && !more && typeof t === "string" && t.trim() ? [[k, t.trim().slice(0, LONGEST)]] : [];
      })
    ),
    since: Object.fromEntries(Object.entries(s.since ?? {}).filter(([w, d]) => isWhat(w) && isDay(d))),
  };
}
export const explain = (what: What, day: string, cause: string) => (s: QcSave): QcSave => {
  const { [`${what} ${day}`]: _, ...rest } = s.causes;
  return { ...s, causes: cause.trim() ? { ...rest, [`${what} ${day}`]: cause.trim().slice(0, LONGEST) } : rest };
};
export const measureAgain = (what: What, day: string) => (s: QcSave): QcSave => ({ ...s, since: { ...s.since, [what]: day } });

// What really happened, from the other saves. Today isn't over, so its steps and opens
// don't count yet. Last night does.
export function lineOf(saves: { sleep: unknown; steps: unknown; apps: unknown }, today: string): Line {
  const walk = readWalk(saves.steps);
  const apps = readApps(saves.apps).days;
  const inOrder = (l: Sample[]) => l.sort((a, b) => a.day.localeCompare(b.day));
  // The counter started in the middle of its first day.
  const days = Object.keys(apps).filter((d) => d < today).sort().slice(1);
  const insta = Object.values(apps).some((d) => d.instagram);
  return {
    today,
    samples: {
      sleep: inOrder(Object.entries(nightsOf(saves.sleep)).filter(([d]) => isDay(d) && d <= today).map(([day, n]) => ({ day, value: n.asleep }))),
      steps: inOrder(Object.entries(walk.days).filter(([d, n]) => d < today && n > 0).map(([day, value]) => ({ day, value }))),
      opens: insta ? days.map((day) => ({ day, value: apps[day].instagram?.n ?? 0 })) : [],
    },
    spec: { sleep: 7 * 60, steps: walk.goal },
  };
}

export type Kind = "out" | "run" | "trend";
export interface Alarm {
  what: What;
  day: string;
  value: number;
  kind: Kind;
  side: 1 | -1; // too high, or too low
  from: string; // the first day it's about
}
export interface Limits {
  mean: number;
  upper: number;
  lower: number | null; // null when it would be under zero
  sigma: number;
}
export interface Checked {
  what: What;
  all: Sample[]; // since the last time you asked for new limits
  known: number; // days without a special cause, these make the limits
  limits: Limits | null;
  alarms: Alarm[];
  cpk: number | null; // how well it fits the spec, only with locked limits
}
const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;

export function check(what: What, line: Line, save: QcSave): Checked {
  const all = line.samples[what].filter((s) => s.day >= (save.since[what] ?? ""));
  // A day with a cause was something special, so it says nothing about a normal day.
  const used = all.filter((s) => !save.causes[`${what} ${s.day}`]);
  const base = used.slice(0, LOCKED).map((s) => s.value);
  let limits: Limits | null = null;
  if (base.length >= TRIAL) {
    const middle = mean(base);
    const range = mean(base.slice(1).map((v, i) => Math.abs(v - base[i])));
    const lower = middle - WIDTH * range;
    if (range > 0) limits = { mean: middle, upper: middle + WIDTH * range, lower: lower > 0 ? lower : null, sigma: range / D2 };
  }
  const alarms: Alarm[] = [];
  let [side, run, runFrom, way, trend, trendFrom] = [0, 0, "", 0, 1, ""];
  if (limits)
    used.forEach((s, i) => {
      const now = Math.sign(s.value - limits.mean);
      if (!now || now !== side) [side, run, runFrom] = [now, 0, s.day];
      run += now ? 1 : 0;
      const step = i ? Math.sign(s.value - used[i - 1].value) : 0;
      if (!step || step !== way) [way, trend, trendFrom] = [step, 1, i ? used[i - 1].day : s.day];
      trend += step ? 1 : 0;
      const add = (kind: Kind, to: number, from: string) => alarms.push({ what, day: s.day, value: s.value, kind, side: to > 0 ? 1 : -1, from });
      if (s.value > limits.upper) add("out", 1, s.day);
      else if (limits.lower !== null && s.value < limits.lower) add("out", -1, s.day);
      else if (run === RUN) add("run", side, runFrom);
      else if (trend === TREND) add("trend", way, trendFrom);
    });
  const spec = line.spec[what];
  return { what, all, known: used.length, limits, alarms, cpk: limits && spec && base.length >= LOCKED ? (limits.mean - spec) / (3 * limits.sigma) : null };
}
// The ones that keep the line stopped until you say what happened.
export const openAlarms = (line: Line, save: QcSave): Alarm[] =>
  WHATS.flatMap((w) => check(w, line, save).alarms)
    .filter((a) => a.day > moveDay(line.today, -FRESH))
    .sort((a, b) => b.day.localeCompare(a.day));

// What they are, in words.
export const say = (what: What, value: number) => (what === "sleep" ? hoursText(Math.round(value)) : what === "steps" ? `${Math.round(value).toLocaleString("en-US")} steps` : `${Math.round(value * 10) / 10} ${value === 1 ? "open" : "opens"}`);
export const dayText = (what: What, day: string, short = false) => {
  const d = new Date(`${day}T12:00:00Z`);
  const text = d.toLocaleDateString("en-US", short ? { timeZone: "UTC", month: "short", day: "numeric" } : { timeZone: "UTC", weekday: "long", month: "long", day: "numeric" });
  return short || what !== "sleep" ? text : `Night of ${text}`;
};
const NAME: Record<What, string> = { sleep: "Sleep", steps: "Steps", opens: "Instagram opens" };
export function why(a: Alarm, limits: Limits): string {
  if (a.kind === "out") return a.side > 0 ? `Above the upper limit, ${say(a.what, limits.upper)}.` : `Below the lower limit, ${say(a.what, limits.lower ?? 0)}.`;
  const since = dayText("steps", a.from, true);
  if (a.kind === "run") return `${NAME[a.what]}: 8 in a row ${a.side > 0 ? "above" : "below"} the average, since ${since}. That’s not luck, something changed.`;
  return `${NAME[a.what]}: 6 in a row, each one ${a.side > 0 ? "higher" : "lower"} than the last, since ${since}.`;
}

// Good news also stops the line. Bun doesn't care, a rule is a rule.
const BUN: Record<What, Record<1 | -1, string[]>> = {
  sleep: {
    [-1]: ["this night is too small. i held it up to the light. i can see through it", "someone took hours out of this night. i’m checking everyone’s pockets"],
    1: ["this night is too BIG. it doesn’t fit in the box. did you hibernate. respect", "so much sleep. suspicious. i also did that once and it was called tuesday"],
  },
  steps: {
    [-1]: ["these steps are too few. the shoes filed a complaint, they were lonely", "i counted the steps twice. it was fast. there weren’t many"],
    1: ["too many steps. was something chasing you. was it me", "the steps came in and the scale broke. who is paying for the scale"],
  },
  opens: {
    [-1]: ["you barely opened instagram. i stopped the line because i got scared", "almost no instagram. is this a sample from someone else"],
    1: ["instagram came out bent. too many opens. i’m putting it in the bad box", "i pressed the red button. i always wanted to press the red button. also, instagram"],
  },
};
const FINE = ["everything is inside the limits. boring. perfect. boring", "i inspected your week and only ate a little of it", "passed. i have a stamp now. i stamped the wall too", "the line is running. nobody gets hurt. i’m wearing the small helmet", "no defects. i looked very hard. i wanted to find one"];
const EARLY = ["not enough days to judge you yet. i’m judging the lunch instead", "i can’t make limits from this few days. i asked. the clipboard said no", "come back with more days. i’ll be here. i live here now", "one day is a story. twenty days is statistics. i read that on my mug"];
const nth = (day: string) => Math.round(Date.parse(day) / 864e5);
export function bunSays(line: Line, checked: Checked[], open: Alarm[]): string {
  const n = nth(line.today);
  if (open.length) return BUN[open[0].what][open[0].side][n % 2];
  const l = checked.some((c) => c.limits) ? FINE : EARLY;
  return l[n % l.length];
}
export const CAUSES = ["Exam stuff", "Friends", "Too tired", "Good food", "The weather", "One more video", "Work", "It was Bun"];

// Sixty days that never happened, to see what a full chart looks like.
export function madeUp(today: string): Line {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const bell = () => random() + random() + random() + random() - 2;
  const make = (f: (i: number) => number, last: number) => Array.from({ length: 60 }, (_, i) => ({ day: moveDay(today, i - 60 + last), value: Math.max(0, Math.round(f(i))) }));
  return {
    today,
    samples: {
      sleep: make((i) => (i === 57 ? 170 : i > 36 && i < 46 ? 470 + bell() * 25 : 418 + bell() * 52), 0),
      steps: make((i) => (i === 31 ? 21400 : 6900 + bell() * 2100), 0),
      opens: make((i) => (i === 44 ? 61 : 22 + bell() * 9), 0),
    },
    spec: { sleep: 420, steps: 6000 },
  };
}
