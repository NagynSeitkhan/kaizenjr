import { prisma } from "@course-dashboard/db";
import { rowsOf, NAMES, readApps } from "@/lib/apps";
import { DAY, dayKey, show } from "@/lib/items";
import { JAR, readJar } from "@/lib/jar";
import { jobOf, type Job } from "@/lib/jobs";
import { KAZAKH, readKazakh } from "@/lib/kazakh";
import { nightsOf } from "@/lib/nights";
import { tasksOn } from "@/lib/pet";
import { readShow } from "@/lib/talkshow";
import { MOOD, readMood, type Level } from "@/lib/mood";
import { kmOf, moveDay, readWalk, WALKERS } from "@/lib/walk";
import { readWords } from "@/lib/words";

// Everything that's Wrapped: a week (Monday to Sunday), a month, and the road to IELTS. It's
// counted again every time you look. So a night you corrected later is right in here too, and
// nothing extra is saved. Without music (Spotify doesn't allow it) and without money (that has
// its own).
export const OPENS_AT = 18; // on Sunday, and on the last day of a month
export const EXAM_OVER = 17; // on the day of the exam, like the page for that day (ExamGate)
const weekday = (day: string) => new Date(`${day}T12:00:00Z`).getUTCDay(); // 0 is Sunday
const hourOf = (now: Date) => Number(show(now, { hour: "numeric", hourCycle: "h23" }));
export const lastDay = (month: string) => new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)).toISOString().slice(0, 10);
// The newest week that's ready.
export function lastSunday(now: Date): string {
  const today = dayKey(now);
  const back = weekday(today);
  return moveDay(today, back || hourOf(now) >= OPENS_AT ? -back : -7);
}
// The newest month that's ready.
export function lastMonth(now: Date): string {
  const today = dayKey(now);
  const month = today.slice(0, 7);
  return today === lastDay(month) && hourOf(now) >= OPENS_AT ? month : moveDay(`${month}-01`, -1).slice(0, 7);
}
// The front page says it on Sunday evening and on Monday, and the same for a month.
export interface Ready {
  week: string | null;
  month: string | null;
}
export function freshOnes(now: Date): Ready {
  const near = (day: string) => Date.parse(dayKey(now)) - Date.parse(day) <= DAY;
  const [week, month] = [lastSunday(now), lastMonth(now)];
  return { week: near(week) ? week : null, month: near(lastDay(month)) ? month : null };
}

export interface Stretch {
  id: string; // the Sunday of a week, "2026-12", or "ielts"
  from: string;
  to: string;
  since: string; // the first day the dashboard knows, if that's later than "from"
  days: number; // from there to the end
  marks: number[]; // things done on each of them
  things: number;
  best: { day: string; count: number } | null;
  full: number;
  streak: number;
  sleep: { nights: number; average: number; long: { day: string; minutes: number }; late: { day: string; at: string; past: number } } | null;
  steps: { sum: number; days: number; km: number; squad: number; top: { day: string; n: number } } | null;
  words: number;
  kazakh: number;
  spoken: number; // minutes
  essays: number;
  wrote: number; // words in them
  apps: { n: number; secs: number; top: string; topN: number; days: number } | null;
  jobs: [Job, number][]; // the most first
  good: { n: number; one: string } | null; // from the jar
  climb: { skill: string; from: string; to: string } | null;
  moods: (Level | 0)[]; // the color of each day, 0 without one. Never the words
}

/* eslint-disable @typescript-eslint/no-explicit-any */
const isDay = (x: unknown): x is string => typeof x === "string" && /^\d{4}-\d\d-\d\d$/.test(x);
const top = <T>(all: T[], n: (x: T) => number) => all.reduce((a, b) => (n(b) > n(a) ? b : a));
const past = (ms: number) => (ms + 5 * 36e5 - 12 * 36e5) % 864e5; // ms after noon in Astana
const clock = (ms: number) => show(new Date(ms), { hour: "numeric", minute: "2-digit" });
const evening = (from: number) => dayKey(new Date(from - DAY / 2)); // the evening a night belongs to
const lengthOf = (e: any) => (Array.isArray(e.parts) ? e.parts : []).reduce((n: number, p: any) => n + (String(p?.text ?? "").match(/\S*[\p{L}\p{N}]\S*/gu)?.length ?? 0), 0);

async function everything() {
  const [rows, deadlines, tasks] = await Promise.all([
    prisma.funSave.findMany({ where: { key: { in: ["habit-pet", "sleep", "steps", "words", "speaking", "talkshow", "essays", "apps", JAR, KAZAKH, MOOD] } }, select: { key: true, value: true } }),
    prisma.deadline.findMany({ where: { deletedAt: null, completedAt: { not: null } }, select: { completedAt: true } }),
    prisma.task.findMany({ where: { deletedAt: null, sourceType: { not: "SHEET" }, status: { state: "DONE" } }, select: { status: { select: { updatedAt: true } } } }),
  ]);
  const saves = new Map<string, any>(rows.map((r) => [r.key, JSON.parse(r.value)]));
  const pet = saves.get("habit-pet") ?? null;
  const log: Record<string, any> = pet?.log ?? {};
  const count: Record<string, number> = {};
  for (const [day, l] of Object.entries(log)) if (Array.isArray(l?.done) && l.done.length) count[day] = l.done.length;
  for (const at of [...deadlines.map((d) => d.completedAt!), ...tasks.map((t) => t.status!.updatedAt)]) count[dayKey(at)] = (count[dayKey(at)] ?? 0) + 1;
  const nights = Object.values(nightsOf(saves.get("sleep"))).map((n) => ({ ...n, day: dayKey(new Date(n.to)) }));
  const walk = readWalk(saves.get("steps"));
  const list = (key: string): any[] => (Array.isArray(saves.get(key)?.list) ? saves.get(key).list : []);
  const talks: { day: string; secs: number }[] = [...list("speaking").filter((e) => e?.secs > 0), ...readShow(saves.get("talkshow")).done];
  const apps = readApps(saves.get("apps"));
  const known = [...Object.keys(count), ...nights.map((n) => n.day), ...Object.keys(walk.days), ...Object.keys(apps.days)].sort();
  return {
    pet, log, count, nights, walk, talks, apps,
    words: readWords(saves.get("words")).list,
    kazakh: Object.values(readKazakh(saves.get(KAZAKH)).words),
    essays: list("essays").filter((e) => e?.done),
    jar: readJar(saves.get(JAR)).list,
    moods: readMood(saves.get(MOOD)).days,
    scores: ((Array.isArray(pet?.scores) ? pet.scores : []) as any[]).filter((s) => isDay(s?.date) && typeof s.skill === "string"),
    start: known[0] as string | undefined,
  };
}
type All = Awaited<ReturnType<typeof everything>>;

// The skill that went up the most. Bands only go with bands, and right answers with right answers.
function climbOf(scores: any[]): Stretch["climb"] {
  const found = ["reading", "listening", "writing", "speaking"].flatMap((skill) =>
    [(s: any) => (s.band ? s.band / 9 : null), (s: any) => (!s.band && s.total ? s.got / s.total : null)].flatMap((worth) => {
      const mine = scores.filter((s) => s.skill === skill && worth(s) !== null).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
      const [a, b] = [mine[0], mine.at(-1)];
      const say = (s: any) => (s.band ? `band ${s.band}` : `${Math.round((100 * s.got) / s.total)}% right`);
      return mine.length > 1 && worth(b)! > worth(a)! ? [{ up: worth(b)! - worth(a)!, skill: skill[0].toUpperCase() + skill.slice(1), from: say(a), to: say(b) }] : [];
    })
  );
  if (!found.length) return null;
  const { skill, from, to } = top(found, (x) => x.up);
  return { skill, from, to };
}

function count(a: All, id: string, from: string, to: string): Stretch {
  const since = a.start && a.start > from ? a.start : from;
  const inside = (day: string) => day >= from && day <= to;
  const days: string[] = [];
  for (let d = since; d <= to; d = moveDay(d, 1)) days.push(d);
  const done = days.filter((d) => a.count[d]).map((day) => ({ day, count: a.count[day] }));
  const slept = a.nights.filter((n) => inside(n.day));
  const walked = days.filter((d) => a.walk.days[d]).map((day) => ({ day, n: a.walk.days[day] }));
  const sum = walked.reduce((n, d) => n + d.n, 0);
  const late = slept.length ? top(slept, (n) => past(n.from)) : null;
  const long = slept.length ? top(slept, (n) => n.asleep) : null;
  const uses = days.flatMap((d) => rowsOf(a.apps.days[d]));
  const byApp = Object.entries(uses.reduce<Record<string, number>>((all, u) => ({ ...all, [u.app]: (all[u.app] ?? 0) + u.n }), {})).sort((x, y) => y[1] - x[1]);
  const opens = uses.reduce((n, u) => n + u.n, 0);
  const jobs: Partial<Record<Job, number>> = {};
  for (const d of days) {
    const ticked = new Set(Array.isArray(a.log[d]?.done) ? a.log[d].done : []);
    for (const t of ticked.size ? tasksOn(a.pet, d) : []) {
      const job = ticked.has(t.id) && jobOf(t);
      if (job) jobs[job] = (jobs[job] ?? 0) + 1;
    }
  }
  let streak = 0;
  let run = 0;
  for (const d of days) streak = Math.max(streak, (run = a.count[d] ? run + 1 : 0));
  const essays = a.essays.filter((e) => inside(String(e.day)));
  const good = a.jar.filter((g) => inside(g.day));
  return {
    id,
    from,
    to,
    since,
    days: days.length,
    marks: days.map((d) => a.count[d] ?? 0),
    things: done.reduce((n, d) => n + d.count, 0),
    best: done.length ? top(done, (d) => d.count) : null,
    full: days.filter((d) => a.log[d]?.done?.length && a.log[d].done.length >= a.log[d].total).length,
    streak,
    sleep: late && long ? {
      nights: slept.length,
      average: Math.round(slept.reduce((n, x) => n + x.asleep, 0) / slept.length),
      long: { day: long.day, minutes: long.asleep },
      late: { day: evening(late.from), at: clock(late.from), past: past(late.from) / 36e5 },
    } : null,
    steps: walked.length ? { sum, days: walked.length, km: kmOf(sum), squad: kmOf(sum) * WALKERS, top: top(walked, (d) => d.n) } : null,
    words: a.words.filter((w) => inside(w.day)).length,
    kazakh: a.kazakh.filter((w) => inside(w.day)).length,
    spoken: Math.round(a.talks.filter((t) => inside(t.day)).reduce((n, t) => n + t.secs, 0) / 60),
    essays: essays.length,
    wrote: essays.reduce((n, e) => n + lengthOf(e), 0),
    apps: opens ? { n: opens, secs: uses.reduce((n, u) => n + u.secs, 0), top: NAMES[byApp[0][0] as keyof typeof NAMES], topN: byApp[0][1], days: days.filter((d) => a.apps.days[d]).length } : null,
    jobs: (Object.entries(jobs) as [Job, number][]).sort((x, y) => y[1] - x[1]),
    good: good.length ? { n: good.length, one: good[Math.floor(good.length / 2)].text } : null,
    moods: days.map((d) => a.moods[d]?.m ?? 0),
    climb: climbOf(a.scores.filter((s) => inside(s.date))),
  };
}

const something = (s: Stretch) => !!(s.things || s.sleep || s.steps || s.apps);
export interface AllWrapped {
  weeks: Stretch[]; // the newest first
  months: Stretch[];
  exam: { day: string; is: Stretch | null } | null; // null until it's over
}
export async function getWrapped(now: Date): Promise<AllWrapped> {
  const a = await everything();
  const today = dayKey(now);
  const out: AllWrapped = { weeks: [], months: [], exam: null };
  if (isDay(a.pet?.exam)) {
    const { exam, start } = a.pet;
    const over = today > exam || (today === exam && hourOf(now) >= EXAM_OVER);
    const from = isDay(start) && start <= exam ? start : (a.start ?? exam);
    out.exam = { day: exam, is: over && from <= exam ? count(a, "ielts", from, exam) : null };
  }
  if (!a.start) return out;
  for (let sunday = lastSunday(now); sunday >= a.start && out.weeks.length < 60; sunday = moveDay(sunday, -7)) out.weeks.push(count(a, sunday, moveDay(sunday, -6), sunday));
  for (let month = lastMonth(now); lastDay(month) >= a.start && out.months.length < 36; month = moveDay(`${month}-01`, -1).slice(0, 7)) out.months.push(count(a, month, `${month}-01`, lastDay(month)));
  return { ...out, weeks: out.weeks.filter(something), months: out.months.filter(something) };
}

// The numbers behind the Squad Awards (lib/awards.ts), three nominees for each.
export interface AwardFacts {
  year: Stretch;
  nights: { day: string; at: string }[]; // in bed the earliest
  walks: { day: string; n: number }[];
  days: { day: string; count: number }[];
  apps: { name: string; n: number }[];
}
export async function getAwardFacts(year: string): Promise<AwardFacts> {
  const a = await everything();
  const s = count(a, year, `${year}-01-01`, `${year}-12-31`);
  const inside = (day: string) => day >= s.from && day <= s.to;
  const uses: Record<string, number> = {};
  for (const [day, d] of Object.entries(a.apps.days)) if (inside(day)) for (const u of rowsOf(d)) uses[NAMES[u.app]] = (uses[NAMES[u.app]] ?? 0) + u.n;
  const three = <T>(all: T[], n: (x: T) => number) => [...all].sort((x, y) => n(y) - n(x)).slice(0, 3);
  return {
    year: s,
    // A nap isn't a bedtime.
    nights: three(a.nights.filter((n) => inside(evening(n.from)) && past(n.from) >= 7 * 36e5 && n.asleep >= 240), (n) => -past(n.from)).map((n) => ({ day: evening(n.from), at: clock(n.from) })),
    walks: three(Object.entries(a.walk.days).filter(([d, n]) => inside(d) && n > 0).map(([day, n]) => ({ day, n })), (d) => d.n),
    days: three(Object.entries(a.count).filter(([d]) => inside(d)).map(([day, n]) => ({ day, count: n })), (d) => d.count),
    apps: three(Object.entries(uses).map(([name, n]) => ({ name, n })), (x) => x.n),
  };
}
