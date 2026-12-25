import { cache } from "react";
import { prisma } from "@course-dashboard/db";

// Reads the study pet's save (public/fun/habit-pet.html writes it) for the pages
// that need the study plan on the server. Nothing here changes it.
interface PlanTask {
  id: string;
  name: string;
}
export interface PlanDay {
  title: string;
  tasks: { name: string; done: boolean }[];
}
export interface Exam {
  day: string;
  time: string[];
  place: string;
  bring: string[];
}

const isTask = (x: unknown): x is PlanTask => !!x && typeof (x as PlanTask).id === "string" && typeof (x as PlanTask).name === "string";
const tasksIn = (x: unknown) => (Array.isArray(x) ? x.filter(isTask) : []);
const lines = (x: unknown) => (typeof x === "string" ? x.split("\n").map((l) => l.trim()).filter(Boolean) : []);

export const getPlan = cache(async () => {
  let save: Record<string, any> | null = null;
  try {
    const row = await prisma.funSave.findUnique({ where: { key: "habit-pet" }, select: { value: true } });
    save = row && JSON.parse(row.value);
  } catch {} // the pages still work without the plan
  const details = save?.examDay;
  const exam: Exam | null = /^\d{4}-\d\d-\d\d$/.test(save?.exam)
    ? { day: save!.exam, time: lines(details?.time), place: typeof details?.place === "string" ? details.place : "", bring: lines(details?.bring) }
    : null;
  return {
    exam,
    // The same rule as tasksOn() on the pet page: the plan plus your own daily habits, or just the habits.
    on(day: string): PlanDay {
      const planned = save?.plan?.[day];
      const habits = tasksIn(save?.habits);
      const tasks = planned ? [...tasksIn(planned.tasks), ...habits.filter((h) => h.id.startsWith("h"))] : habits;
      const done = new Set(Array.isArray(save?.log?.[day]?.done) ? save.log[day].done : []);
      return { title: typeof planned?.title === "string" ? planned.title : "", tasks: tasks.map((t) => ({ name: t.name, done: done.has(t.id) })) };
    },
  };
});
