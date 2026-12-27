import { prisma } from "@course-dashboard/db";
import { dayKey } from "@/lib/items";
import { nightsOf } from "@/lib/nights";
import { tasksOn } from "@/lib/pet";
import type { Practice } from "@/lib/speaking";

// Everything on the Numbers page, counted from the saves. Nothing here is stored.
export interface Point {
  day: string; // the day after the night
  hours: number;
  value: number; // percent, or a band
  text: string;
}
export type View = "list" | "reading" | "listening" | "writing" | "speaking";
export interface Numbers {
  points: Record<View, Point[]>;
  totals: { name: string; value: string }[];
  since: string; // the first day, "" before there is one
}

const isDay = (k: string) => /^\d{4}-\d\d-\d\d$/.test(k);
const words = (text: string) => text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const nextDay = (day: string) => new Date(Date.parse(day) + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
const whole = (n: number) => Math.round(n).toLocaleString("en-US");

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function getNumbers(): Promise<Numbers> {
  const rows = await prisma.funSave.findMany({ where: { key: { in: ["habit-pet", "sleep", "essays", "speaking"] } }, select: { key: true, value: true } });
  const saves = new Map<string, any>(rows.map((r) => [r.key, JSON.parse(r.value)]));
  const pet = saves.get("habit-pet");
  const today = dayKey(new Date());
  const nights = Object.values(nightsOf(saves.get("sleep")));
  const slept = new Map(nights.map((n) => [dayKey(new Date(n.to)), n.asleep]));

  const share = (day: string) => {
    const ids = tasksOn(pet, day).map((t) => t.id);
    const done = ids.filter((id) => pet?.log?.[day]?.done?.includes?.(id)).length;
    return { done, total: ids.length };
  };
  const points: Numbers["points"] = { list: [], reading: [], listening: [], writing: [], speaking: [] };
  const add = (view: View, day: string, value: number, text: string) => {
    const minutes = slept.get(day);
    if (minutes) points[view].push({ day, hours: minutes / 60, value, text });
  };
  for (const day of slept.keys()) {
    if (!pet || day >= today || day < pet.start) continue; // today isn't over yet
    const { done, total } = share(day);
    if (total) add("list", day, (100 * done) / total, `${done} of ${total} done`);
  }
  for (const s of pet?.scores ?? []) {
    if (!isDay(s?.date) || !Object.hasOwn(points, s.skill) || s.skill === "list") continue;
    if (s.band) add(s.skill, s.date, s.band, `band ${s.band}`);
    else if (s.total) add(s.skill, s.date, (100 * s.got) / s.total, `${s.got} of ${s.total} right`);
  }
  for (const list of Object.values(points)) list.sort((a, b) => (a.day < b.day ? -1 : 1));

  const logged = Object.keys(pet?.log ?? {}).filter((k) => isDay(k) && k <= today && pet.log[k]?.done?.length).sort();
  let streak = 0;
  let run = 0;
  logged.forEach((k, i) => {
    run = i && nextDay(logged[i - 1]) === k ? run + 1 : 1;
    streak = Math.max(streak, run);
  });
  const full = logged.filter((k) => pet.log[k].total && pet.log[k].done.length >= pet.log[k].total).length;
  const essays = ((saves.get("essays")?.list ?? []) as any[]).filter((e) => e?.done);
  const written = essays.reduce((sum, e) => sum + e.parts.reduce((n: number, p: any) => n + words(String(p?.text ?? "")), 0), 0);
  const spoken = ((saves.get("speaking")?.list ?? []) as Practice[]).reduce((sum, e) => sum + e.secs, 0) / 60;
  const asleep = nights.reduce((sum, n) => sum + n.asleep, 0);
  const totals = [
    ["Things eaten", whole(logged.reduce((sum, k) => sum + pet.log[k].done.length, 0))],
    ["Full days", whole(full)],
    ["Longest streak", `${streak} ${streak === 1 ? "day" : "days"}`],
    ["Nights tracked", whole(nights.length)],
    ["Hours asleep", whole(asleep / 60)],
    ["Words in essays", whole(written)],
    ["Minutes of speaking", whole(spoken)],
    ["Scores saved", whole((pet?.scores ?? []).length)],
  ].map(([name, value]) => ({ name, value }));
  return { points, totals, since: isDay(pet?.start) ? pet.start : "" };
}
