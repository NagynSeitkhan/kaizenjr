import { prisma } from "@course-dashboard/db";
import { USER_TIMEZONE } from "@course-dashboard/shared";
import { dayKey } from "@/lib/items";
import { petChanged } from "@/lib/live";
import { asleep, hoursText, isGuess, nightsOf, readSleep, SLEEP, type Slept, type SleepLog } from "@/lib/nights";
import { tasksOn } from "@/lib/pet";
import { editSave } from "@/lib/saves";

// What happens when Sleep Focus goes on and off on your iPhone. Going on tucks
// the pet in, the same as the "Going to sleep" button. The time in between is
// your time in bed (lib/nights.ts takes off the time until you fell asleep), and it
// has its own save that only this file writes.
const HOUR = 60 * 60 * 1000;

// A night belongs to the evening it started on, like on the pet page.
const nightOf = (ms: number) => dayKey(new Date(ms - 12 * HOUR));
const minutesAfterNoon = (ms: number) => {
  const [h, m] = new Date(ms - 12 * HOUR).toLocaleTimeString("en-GB", { timeZone: USER_TIMEZONE, hour: "2-digit", minute: "2-digit" }).split(":").map(Number);
  return h * 60 + m;
};

export async function getSleep(): Promise<SleepLog> {
  const row = await prisma.funSave.findUnique({ where: { key: SLEEP }, select: { value: true } }).catch(() => null);
  return readSleep(row && JSON.parse(row.value));
}
// Every change starts from what's really saved. If that can't be read, it fails instead of
// starting an empty list over all your nights.
const change = (edit: (log: SleepLog) => SleepLog) => editSave(SLEEP, readSleep, edit);

export async function fellAsleep(now: number): Promise<string> {
  await change((log) => ({ ...log, since: now }));
  return tuckIn(now);
}
export async function wokeUp(now: number): Promise<string> {
  let since = 0;
  let counts = false;
  let minutes = 0;
  const log = await change((old) => {
    since = old.since;
    if (!since) return old;
    minutes = Math.round((now - since) / 60_000);
    // Under 20 minutes is a try-out or a change of mind, over 16 hours means the "off" got lost once.
    counts = minutes >= 20 && minutes <= 16 * 60;
    if (!counts) return { ...old, since: 0 };
    const day = nightOf(since);
    const night = old.nights[day]; // up for a while and back to bed: it all counts together
    return { ...old, since: 0, nights: { ...old.nights, [day]: { ...night, from: night?.from ?? since, to: now, minutes: (night?.minutes ?? 0) + minutes } } };
  });
  if (!since) return "Good morning! Sleep Focus wasn't on, so there's nothing to count.";
  const slept = counts ? asleep(log.nights[nightOf(since)], log.usual) : 0;
  if (counts) await tellPet(now, slept).catch(() => undefined); // the hours are saved either way
  return counts ? `Good morning! You slept about ${hoursText(slept)}.` : minutes < 20 ? "That was too short to count as sleep." : "That was too long to be one night, so it isn't counted.";
}

// "I fell asleep in ...", for the last night. And your usual time, for the nights you didn't say it.
export async function sayFell(fell: unknown, now: Date): Promise<boolean> {
  if (!isGuess(fell)) return false;
  let day = "";
  const log = await change((old) => {
    day = lastNight(old, now)?.day ?? "";
    return day ? { ...old, nights: { ...old.nights, [day]: { ...old.nights[day], fell } } } : old;
  });
  if (!day) return false;
  await tellPet(now.getTime(), asleep(log.nights[day], log.usual)).catch(() => undefined);
  return true;
}
export async function setUsual(usual: unknown) {
  if (isGuess(usual)) await change((log) => ({ ...log, usual }));
}

// So the squad knows if it's a sleepy morning. The pet page reads "slept".
async function tellPet(now: number, minutes: number) {
  for (let i = 0; i < 5; i++) {
    const row = await prisma.funSave.findUnique({ where: { key: "habit-pet" } });
    if (!row) return;
    const save = JSON.parse(row.value);
    const value = JSON.stringify({ ...save, v: Math.max(3, save.v ?? 0), slept: { day: dayKey(new Date(now)), minutes, at: now } });
    const { count } = await prisma.funSave.updateMany({ where: { key: "habit-pet", version: row.version }, data: { value, version: { increment: 1 } } });
    if (count) return petChanged();
  }
}

// The last night, if you woke up from it today.
export function lastNight(log: SleepLog, now: Date): (Slept & { day: string }) | null {
  const nights = nightsOf(log);
  const day = [nightOf(now.getTime() - 12 * HOUR), nightOf(now.getTime())].find((d) => nights[d] && dayKey(new Date(nights[d].to)) === dayKey(now));
  return day ? { ...nights[day], day } : null;
}
export function lastNights(log: SleepLog, now: Date, count: number) {
  const nights = nightsOf(log);
  return Array.from({ length: count }, (_, i) => dayKey(new Date(now.getTime() - (count - i) * 24 * HOUR))).map((day) => ({ day, minutes: nights[day]?.asleep ?? null }));
}

/* eslint-disable @typescript-eslint/no-explicit-any */
// jobOf() on the pet page, for the one job that matters here.
const OTHER_JOBS = ["read", "check", "listen", "write", "speak", "list", "fix", "send", "rest", "pack", "route", "id", "words"];
const isSleepHabit = (h: { id: string; name: string }) =>
  h.id === "sleep" || (!OTHER_JOBS.includes(h.id) && /\bsleep|\bbed/i.test(h.name) && !/mistake|speak|listen|writ|essay|\bread/i.test(h.name));

// tuckIn() on the pet page, for when no page is open. It goes by the same clock and the same rules.
async function tuckIn(now: number): Promise<string> {
  for (let i = 0; i < 5; i++) {
    const row = await prisma.funSave.findUnique({ where: { key: "habit-pet" } });
    const save: any = row && JSON.parse(row.value);
    if (!row || !/^\d\d:\d\d$/.test(save?.bed?.at ?? "")) return "Good night! Set a bedtime on the pet page and the squad goes to bed with you.";
    const [h, m] = save.bed.at.split(":").map(Number);
    const bed = (h * 60 + m + 720) % 1440;
    const at = minutesAfterNoon(now);
    const night = nightOf(now);
    if (at >= Math.max(1020, bed + 180)) return "Good night! It's already morning, so this doesn't count as a bedtime.";
    if (at < bed - 180) return "Good night! It's too early to count as a bedtime.";
    if (save.bed.nights?.[night]) return "Already tucked in. Sleep well!";
    const ok = at <= bed + 15;
    save.bed.nights = { ...save.bed.nights, [night]: { at, ok } };
    const today = dayKey(new Date(now));
    if (ok && night === today) {
      const tasks = tasksOn(save, today);
      const habit = tasks.find(isSleepHabit);
      const done: string[] = save.log?.[today]?.done ?? [];
      if (habit && !done.includes(habit.id)) save.log = { ...save.log, [today]: { done: [...done, habit.id], total: tasks.length } };
    }
    const { count } = await prisma.funSave.updateMany({ where: { key: "habit-pet", version: row.version }, data: { value: JSON.stringify(save), version: { increment: 1 } } });
    if (!count) continue; // the pet page saved something in between, so start from that
    petChanged();
    return ok ? "Tucked in on time. Sleep well!" : "Tucked in. A bit late, but still good. Sleep well!";
  }
  throw new Error("The pet's save kept changing");
}
