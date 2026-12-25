import { cache } from "react";
import { prisma } from "@course-dashboard/db";

// Reads the study pet's save (public/fun/habit-pet.html writes it) for the pages
// that need the study plan on the server. Nothing here changes it.
interface PlanTask {
  id: string;
  name: string;
  timer?: string | null;
  topic?: string;
}
export interface WritingTask {
  kind: "1" | "2" | "full";
  name: string;
  topic: string;
  done: boolean;
}
const WRITING: Record<string, WritingTask["kind"]> = { task1: "1", task2: "2", writing: "2", writing60: "full" };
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

const JOB = /speak/i;
const isTask = (x: unknown): x is PlanTask => !!x && typeof (x as PlanTask).id === "string" && typeof (x as PlanTask).name === "string";
const tasksIn = (x: unknown) => (Array.isArray(x) ? x.filter(isTask) : []);
const lines = (x: unknown) => (typeof x === "string" ? x.split("\n").map((l) => l.trim()).filter(Boolean) : []);

// The same rule as tasksOn() on the pet page: the plan plus your own daily habits, or just the habits.
/* eslint-disable-next-line @typescript-eslint/no-explicit-any */
export function tasksOn(save: Record<string, any> | null, day: string): PlanTask[] {
  const plan = save?.plan?.[day];
  const habits = tasksIn(save?.habits);
  return plan ? [...tasksIn(plan.tasks), ...habits.filter((h) => h.id.startsWith("h"))] : habits;
}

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
  function planned(day: string) {
    const plan = save?.plan?.[day];
    const done = new Set(Array.isArray(save?.log?.[day]?.done) ? save.log[day].done : []);
    return { title: typeof plan?.title === "string" ? plan.title : "", tasks: tasksOn(save, day).map((t) => ({ ...t, done: done.has(t.id) })) };
  }
  return {
    exam,
    bedtime: /^\d\d:\d\d$/.test(save?.bed?.at),
    on(day: string): PlanDay {
      const { title, tasks } = planned(day);
      return { title, tasks: tasks.map(({ name, done }) => ({ name, done })) };
    },
    // The Part 2 card that the plan has for this day.
    speaking: (day: string) => planned(day).tasks.find((t) => t.topic && (t.id === "speak" || JOB.test(t.name)))?.topic ?? "",
    writing: (day: string): WritingTask[] =>
      planned(day).tasks.flatMap((t) =>
        t.timer && Object.hasOwn(WRITING, t.timer) ? [{ kind: WRITING[t.timer], name: t.name, topic: typeof t.topic === "string" ? t.topic : "", done: t.done }] : []
      ),
  };
});
