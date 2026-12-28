import { prisma } from "@course-dashboard/db";
import { APPS } from "@/lib/apps";
import { DAY, dayKey, show } from "@/lib/items";
import { nightsOf, SLEEP } from "@/lib/nights";
import { tasksOn } from "@/lib/pet";
import { lineOf } from "@/lib/qc";
import type { Day, Measure } from "@/lib/twins";
import { STEPS } from "@/lib/walk";

// Your finished days as numbers, counted from the other saves every time. Nothing is stored.
/* eslint-disable @typescript-eslint/no-explicit-any */
export function daysFrom(saves: { sleep: unknown; steps: unknown; apps: unknown; pet: any }, today: string): Day[] {
  const days = new Map<string, Day>();
  const put = (day: string, m: Measure, v: number) => day < today && days.set(day, { ...(days.get(day) ?? { day }), [m]: v });
  for (const n of Object.values(nightsOf(saves.sleep))) {
    const day = dayKey(new Date(n.to)); // the night belongs to the day after it
    put(day, "sleep", n.asleep);
    const [h, min] = show(new Date(n.from), { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).split(":").map(Number);
    put(day, "bed", (h * 60 + min + 720) % 1440); // minutes after noon
  }
  const { samples } = lineOf(saves, today);
  for (const s of samples.steps) put(s.day, "steps", s.value);
  for (const s of samples.opens) put(s.day, "opens", s.value);
  const { pet } = saves;
  if (/^\d{4}-\d\d-\d\d$/.test(pet?.start))
    for (let day: string = pet.start; day < today; day = new Date(Date.parse(day) + DAY).toISOString().slice(0, 10)) {
      const ids = tasksOn(pet, day).map((t) => t.id);
      if (ids.length) put(day, "list", Math.round((100 * ids.filter((id) => pet.log?.[day]?.done?.includes?.(id)).length) / ids.length));
    }
  return [...days.values()].sort((a, b) => a.day.localeCompare(b.day));
}
export async function getDays(now: Date): Promise<Day[]> {
  const rows = await prisma.funSave.findMany({ where: { key: { in: [SLEEP, STEPS, APPS, "habit-pet"] } }, select: { key: true, value: true } });
  const of = (key: string) => JSON.parse(rows.find((r) => r.key === key)?.value ?? "null");
  return daysFrom({ sleep: of(SLEEP), steps: of(STEPS), apps: of(APPS), pet: of("habit-pet") }, dayKey(now));
}
