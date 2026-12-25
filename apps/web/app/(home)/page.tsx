import Link from "next/link";
import { prisma, type Prisma } from "@course-dashboard/db";
import { USER_TIMEZONE } from "@course-dashboard/shared";
import { AddBar } from "@/components/AddBar";
import { ComingUp, type Item } from "@/components/ComingUp";
import { MoodleRefresh } from "@/components/MoodleRefresh";
import { Notice } from "@/components/Notice";
import { PetFrame } from "@/components/PetFrame";
import { Scene } from "@/components/Scene";
import { TodayPanel } from "@/components/TodayPanel";
import { moodleStatus } from "@/lib/moodle";

export const dynamic = "force-dynamic";

const DAY = 24 * 60 * 60 * 1000;
const dayKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: USER_TIMEZONE });
const show = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleString("en-US", { timeZone: USER_TIMEZONE, ...o });
const GROUPS = ["Overdue", "Today", "Tomorrow", "This week", "Later", "Anytime"] as const;

function groupOf(due: Date | null, now: Date): (typeof GROUPS)[number] {
  if (!due) return "Anytime";
  if (due < now) return "Overdue";
  if (dayKey(due) === dayKey(now)) return "Today";
  if (dayKey(due) === dayKey(new Date(now.getTime() + DAY))) return "Tomorrow";
  return due.getTime() - now.getTime() < 7 * DAY ? "This week" : "Later";
}
function when(due: Date | null, now: Date): string | null {
  if (!due) return null;
  const time = show(due, { hour: "numeric", minute: "2-digit" });
  const group = groupOf(due, now);
  if (group === "Today" || group === "Tomorrow") return time;
  return `${show(due, group === "This week" ? { weekday: "long" } : { month: "long", day: "numeric" })}, ${time}`;
}

const deadlineItem = (d: Prisma.DeadlineGetPayload<{ include: { course: true } }>, now: Date): Item => ({
  id: d.id,
  type: "deadlines",
  title: d.title,
  about: [d.course?.name, when(d.dueAt, now), ...extras(d), !d.notifyEnabled && "reminders off"].filter(Boolean).join(", "),
  note: null,
  color: d.course?.color ?? null,
  dot: d.source === "MOODLE" ? "b" : "a",
  done: !!d.completedAt,
  dated: true,
  urgent: d.urgent,
  notify: d.notifyEnabled,
  repeats: d.recurrence !== "NONE",
});
const taskItem = (t: Prisma.TaskGetPayload<{ include: { status: true } }>, now: Date): Item => ({
  id: t.id,
  type: "tasks",
  title: t.title,
  about: ["Task", when(t.dueAt, now), ...extras(t)].filter(Boolean).join(", "),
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

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ added?: string; formError?: string; quickAdded?: string; q?: string }>;
}) {
  const params = await searchParams;
  const now = new Date();
  const query = params.q?.trim() || null;

  // A search widens scope to everything matching the title (past deadlines,
  // completed tasks included) instead of just what's currently upcoming/open
  // - otherwise something you're trying to find because it's already done or
  // overdue would be invisible exactly when you're looking for it.
  const title = { contains: query ?? "", mode: "insensitive" as const };
  const [deadlines, tasks, courses, moodle] = await Promise.all([
    prisma.deadline.findMany({
      where: query ? { deletedAt: null, title } : { dueAt: { gte: now }, deletedAt: null, completedAt: null },
      include: { course: true },
      orderBy: { dueAt: "asc" },
      take: 30,
    }),
    prisma.task.findMany({
      where: query ? { deletedAt: null, title } : { status: { state: { not: "DONE" } }, deletedAt: null },
      include: { status: true },
      orderBy: [{ dueAt: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }],
      take: 30,
    }),
    prisma.course.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    moodleStatus(),
  ]);

  const all = [
    ...deadlines.map((d) => ({ due: d.dueAt as Date | null, item: deadlineItem(d, now) })),
    ...tasks.map((t) => ({ due: t.dueAt, item: taskItem(t, now) })),
  ].sort((a, b) => (a.due?.getTime() ?? Infinity) - (b.due?.getTime() ?? Infinity) || 0);
  const groups = query
    ? [
        { name: "Not done", items: all.filter((x) => !x.item.done).map((x) => x.item) },
        { name: "Done", items: all.filter((x) => x.item.done).map((x) => x.item) },
      ]
    : GROUPS.map((name) => ({ name, items: all.filter((x) => groupOf(x.due, now) === name).map((x) => x.item) }));

  const soon = deadlines[0];
  const snack = soon?.title.replace(/\s+(closes|is due)$/i, "");
  const nextUp = !query && soon && soon.dueAt.getTime() - now.getTime() < 2 * DAY && snack.length <= 30 ? snack : null;
  const news =
    params.quickAdded ?? (params.added === "deadline" ? "Deadline added." : params.added === "task" ? "Task added." : null);

  return (
    <>
      <Scene nextUp={nextUp} />
      <main className="wrap">
        {news && <Notice text={news} />}
        {params.formError && (
          <p className="problem" role="alert">
            {params.formError}
          </p>
        )}
        {moodle.stale && <MoodleRefresh />}
        {query ? (
          <section className="panel results" aria-labelledby="foundH">
            <div className="panel-head">
              <h2 id="foundH">Results for “{query}”</h2>
              <Link href="/">Back to today</Link>
            </div>
            <ComingUp key={query} groups={groups} />
            <PetFrame hidden />
          </section>
        ) : (
          <>
            <AddBar courses={courses} />
            <div className="lists">
              <TodayPanel />
              <section className="panel" aria-labelledby="nextH">
                <h2 id="nextH">Coming up</h2>
                <p className="sub">{moodle.connected ? "Moodle and your own tasks, together" : "Your deadlines and tasks"}</p>
                {moodle.error && <p className="sub">Moodle isn’t updating right now. See Settings.</p>}
                <ComingUp groups={groups} />
              </section>
            </div>
          </>
        )}
        <form className="search" method="GET" action="/" role="search">
          <input className="field" name="q" aria-label="Search" placeholder="Search tasks and deadlines, done ones too" defaultValue={query ?? ""} key={query} required />
          <button className="btn plain">Search</button>
        </form>
      </main>
    </>
  );
}
