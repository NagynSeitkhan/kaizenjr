import type { Prisma } from "@course-dashboard/db";
import { USER_TIMEZONE } from "@course-dashboard/shared";
import type { Item } from "@/components/ComingUp";

// Turns deadlines and tasks into the rows that the front page and the week show.
export const DAY = 24 * 60 * 60 * 1000;
export const dayKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: USER_TIMEZONE });
export const show = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleString("en-US", { timeZone: USER_TIMEZONE, ...o });
export const GROUPS = ["Overdue", "Today", "Tomorrow", "This week", "Later", "Anytime"] as const;

export function groupOf(due: Date | null, now: Date): (typeof GROUPS)[number] {
  if (!due) return "Anytime";
  if (due < now) return "Overdue";
  if (dayKey(due) === dayKey(now)) return "Today";
  if (dayKey(due) === dayKey(new Date(now.getTime() + DAY))) return "Tomorrow";
  return due.getTime() - now.getTime() < 7 * DAY ? "This week" : "Later";
}
export function when(due: Date | null, now: Date): string | null {
  if (!due) return null;
  const time = show(due, { hour: "numeric", minute: "2-digit" });
  const group = groupOf(due, now);
  if (group === "Today" || group === "Tomorrow") return time;
  return `${show(due, group === "This week" ? { weekday: "long" } : { month: "long", day: "numeric" })}, ${time}`;
}

export const deadlineItem = (d: Prisma.DeadlineGetPayload<{ include: { course: true } }>, time: string | null): Item => ({
  id: d.id,
  type: "deadlines",
  title: d.title,
  about: [d.course?.name, time, ...extras(d), !d.notifyEnabled && "reminders off"].filter(Boolean).join(", "),
  note: null,
  color: d.course?.color ?? null,
  dot: d.source === "MOODLE" ? "b" : "a",
  done: !!d.completedAt,
  dated: true,
  urgent: d.urgent,
  notify: d.notifyEnabled,
  repeats: d.recurrence !== "NONE",
});
export const taskItem = (t: Prisma.TaskGetPayload<{ include: { status: true } }>, time: string | null): Item => ({
  id: t.id,
  type: "tasks",
  title: t.title,
  about: ["Task", time, ...extras(t)].filter(Boolean).join(", "),
  note: t.context,
  color: null,
  dot: "c",
  done: t.status?.state === "DONE",
  dated: !!t.dueAt,
  urgent: t.urgent,
  notify: null,
  repeats: t.recurrence !== "NONE",
});
const extras = (x: { urgent: boolean; recurrence: string }) => [
  x.urgent && "urgent",
  x.recurrence !== "NONE" && `repeats ${x.recurrence.toLowerCase()}`,
];
