import { prisma } from "@course-dashboard/db";
import { rowsOf, NAMES, readApps } from "@/lib/apps";
import { DAY, dayKey, show } from "@/lib/items";
import { nightsOf } from "@/lib/nights";
import { readShow } from "@/lib/talkshow";
import { kmOf, moveDay, readWalk, WALKERS } from "@/lib/walk";
import { readWords } from "@/lib/words";

// Sunday Wrapped: your week, Monday to Sunday, counted again every time you look. So a night
// you corrected later is right in here too, and nothing extra is saved. Without music
// (Spotify doesn't allow it) and without money (that has its own).
export const OPENS_AT = 18; // on Sunday
const weekday = (day: string) => new Date(`${day}T12:00:00Z`).getUTCDay(); // 0 is Sunday
const hourOf = (now: Date) => Number(show(now, { hour: "numeric", hourCycle: "h23" }));
// The newest week that's ready.
export function lastSunday(now: Date): string {
  const today = dayKey(now);
  const back = weekday(today);
  return moveDay(today, back || hourOf(now) >= OPENS_AT ? -back : -7);
}
// The front page says it on Sunday evening and on Monday.
export const freshSunday = (now: Date) => (Date.parse(dayKey(now)) - Date.parse(lastSunday(now)) <= DAY ? lastSunday(now) : null);

export interface Week {
  sunday: string;
  from: string;
  things: number;
  best: { day: string; count: number } | null;
  full: number;
  sleep: { nights: number; average: number; long: { day: string; minutes: number }; late: { day: string; at: string; past: number } } | null;
  steps: { sum: number; days: number; km: number; squad: number; top: { day: string; n: number } } | null;
  words: number;
  spoken: number; // minutes
  essays: number;
  apps: { n: number; secs: number; top: string; topN: number; days: number } | null;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function getWeeks(now: Date): Promise<Week[]> {
  const [rows, deadlines, tasks] = await Promise.all([
    prisma.funSave.findMany({ where: { key: { in: ["habit-pet", "sleep", "steps", "words", "speaking", "talkshow", "essays", "apps"] } }, select: { key: true, value: true } }),
    prisma.deadline.findMany({ where: { deletedAt: null, completedAt: { not: null } }, select: { completedAt: true } }),
    prisma.task.findMany({ where: { deletedAt: null, sourceType: { not: "SHEET" }, status: { state: "DONE" } }, select: { status: { select: { updatedAt: true } } } }),
  ]);
  const saves = new Map<string, any>(rows.map((r) => [r.key, JSON.parse(r.value)]));
  const log: Record<string, any> = saves.get("habit-pet")?.log ?? {};
  const count: Record<string, number> = {};
  for (const [day, l] of Object.entries(log)) if (Array.isArray(l?.done) && l.done.length) count[day] = l.done.length;
  for (const at of [...deadlines.map((d) => d.completedAt!), ...tasks.map((t) => t.status!.updatedAt)]) count[dayKey(at)] = (count[dayKey(at)] ?? 0) + 1;
  const nights = Object.values(nightsOf(saves.get("sleep"))).map((n) => ({ ...n, day: dayKey(new Date(n.to)) }));
  const walk = readWalk(saves.get("steps"));
  const words = readWords(saves.get("words")).list;
  const list = (key: string): any[] => (Array.isArray(saves.get(key)?.list) ? saves.get(key).list : []);
  const talks: { day: string; secs: number }[] = [...list("speaking").filter((e) => e?.secs > 0), ...readShow(saves.get("talkshow")).done];
  const essays = list("essays").filter((e) => e?.done);
  const apps = readApps(saves.get("apps"));

  const known = [...Object.keys(count), ...nights.map((n) => n.day), ...Object.keys(walk.days), ...Object.keys(apps.days)].sort();
  const weeks: Week[] = [];
  if (!known.length) return weeks;
  for (let sunday = lastSunday(now); sunday >= known[0] && weeks.length < 60; sunday = moveDay(sunday, -7)) {
    const from = moveDay(sunday, -6);
    const inside = (day: string) => day >= from && day <= sunday;
    const days = Array.from({ length: 7 }, (_, i) => moveDay(from, i));
    const top = <T>(all: T[], n: (x: T) => number) => all.reduce((a, b) => (n(b) > n(a) ? b : a));
    const done = days.filter((d) => count[d]).map((day) => ({ day, count: count[day] }));
    const slept = nights.filter((n) => inside(n.day));
    const walked = days.filter((d) => walk.days[d]).map((day) => ({ day, n: walk.days[day] }));
    const sum = walked.reduce((a, d) => a + d.n, 0);
    const past = (ms: number) => (ms + 5 * 36e5 - 12 * 36e5) % 864e5; // ms after noon in Astana
    const late = slept.length ? top(slept, (n) => past(n.from)) : null;
    const long = slept.length ? top(slept, (n) => n.asleep) : null;
    const uses = days.flatMap((d) => rowsOf(apps.days[d]));
    const byApp = Object.entries(uses.reduce<Record<string, number>>((all, u) => ({ ...all, [u.app]: (all[u.app] ?? 0) + u.n }), {})).sort((a, b) => b[1] - a[1]);
    const opens = uses.reduce((a, u) => a + u.n, 0);
    const week: Week = {
      sunday,
      from,
      things: done.reduce((a, d) => a + d.count, 0),
      best: done.length ? top(done, (d) => d.count) : null,
      full: days.filter((d) => log[d]?.done?.length && log[d].done.length >= log[d].total).length,
      sleep: late && long ? {
        nights: slept.length,
        average: Math.round(slept.reduce((a, n) => a + n.asleep, 0) / slept.length),
        long: { day: long.day, minutes: long.asleep },
        late: { day: dayKey(new Date(late.from - DAY / 2)), at: show(new Date(late.from), { hour: "numeric", minute: "2-digit" }), past: past(late.from) / 36e5 },
      } : null,
      steps: walked.length ? { sum, days: walked.length, km: kmOf(sum), squad: kmOf(sum) * WALKERS, top: top(walked, (d) => d.n) } : null,
      words: words.filter((w) => inside(w.day)).length,
      spoken: Math.round(talks.filter((t) => inside(t.day)).reduce((a, t) => a + t.secs, 0) / 60),
      essays: essays.filter((e) => inside(String(e.day))).length,
      apps: opens ? { n: opens, secs: uses.reduce((a, u) => a + u.secs, 0), top: NAMES[byApp[0][0] as keyof typeof NAMES], topN: byApp[0][1], days: days.filter((d) => apps.days[d]).length } : null,
    };
    if (week.things || week.sleep || week.steps || week.apps) weeks.push(week);
  }
  return weeks;
}
