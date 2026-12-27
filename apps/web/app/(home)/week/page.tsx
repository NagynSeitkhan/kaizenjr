import { Suspense } from "react";
import Link from "next/link";
import { prisma } from "@course-dashboard/db";
import { parseUserLocalDateTime } from "@course-dashboard/shared";
import { Cover } from "@/components/Brutal";
import { ComingUp } from "@/components/ComingUp";
import { Scene } from "@/components/Scene";
import { SleepWeek } from "@/components/SleepWeek";
import { DAY, dayKey, deadlineItem, show, taskItem, when } from "@/lib/items";
import { getPlan } from "@/lib/pet";
import { getSleep, lastNights } from "@/lib/sleep";

export const dynamic = "force-dynamic";

const midnight = (day: string) => parseUserLocalDateTime(`${day}T00:00`);

// Seven days on one page: Moodle and your own deadlines, tasks, and the study plan.
export default async function WeekPage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const params = await searchParams;
  const now = new Date();
  const today = dayKey(now);
  const asked = /^20\d\d-\d\d-\d\d$/.test(params.from ?? "") ? midnight(params.from!) : null;
  const start = asked && !Number.isNaN(asked.getTime()) ? asked : midnight(today)!;
  const days = Array.from({ length: 7 }, (_, i) => new Date(start.getTime() + i * DAY));
  const end = new Date(start.getTime() + 7 * DAY);
  const thisWeek = dayKey(start) === today;

  const range = { gte: start, lt: end };
  const open = { status: { state: { not: "DONE" as const } } };
  const [deadlines, tasks, plan, sleep] = await Promise.all([
    prisma.deadline.findMany({ where: { dueAt: range, deletedAt: null }, include: { course: true }, orderBy: { dueAt: "asc" } }),
    prisma.task.findMany({
      where: { deletedAt: null, OR: [{ dueAt: range }, ...(thisWeek ? [{ ...open, dueAt: null }, { ...open, dueAt: { lt: start } }] : [])] },
      include: { status: true },
      orderBy: { dueAt: "asc" },
    }),
    getPlan(),
    getSleep(),
  ]);
  const clock = (d: Date) => show(d, { hour: "numeric", minute: "2-digit" });
  const all = [
    ...deadlines.map((d) => ({ due: d.dueAt as Date | null, item: deadlineItem(d, clock(d.dueAt)) })),
    ...tasks.map((t) => ({ due: t.dueAt, item: taskItem(t, t.dueAt && (t.dueAt < start ? when(t.dueAt, now) : clock(t.dueAt))) })),
  ].sort((a, b) => (a.due?.getTime() ?? 0) - (b.due?.getTime() ?? 0));
  const late = all.filter((x) => x.due && x.due < start).map((x) => x.item);
  const anytime = all.filter((x) => !x.due).map((x) => x.item);

  const short = (d: Date) => show(d, { month: "long", day: "numeric" });
  const link = (weeks: number) => {
    const day = dayKey(new Date(start.getTime() + weeks * 7 * DAY));
    return day === today ? "/week" : `/week?from=${day}`;
  };
  return (
    <>
      <Scene title={thisWeek ? "Next 7 days" : "Week"} sub={`${short(start)} to ${short(days[6])}`} />
      {/* On its own, so React can wait for a part of this long page that comes late. */}
      <Suspense>
      <main className="wrap">
        <nav className="week-nav" aria-label="Weeks">
          <Link href={link(-1)}>7 days back</Link>
          {!thisWeek && <Link href="/week">Today</Link>}
          <Link href={link(1)}>7 days ahead</Link>
        </nav>
        {late.length > 0 && (
          <section className="panel week-extra" aria-labelledby="lateH">
            <h2 id="lateH">Overdue</h2>
            <ComingUp bare groups={[{ name: "late", items: late }]} />
          </section>
        )}
        <ol className="week">
          {days.map((d) => {
            const key = dayKey(d);
            const items = all.filter((x) => x.due && dayKey(x.due) === key && x.due >= start).map((x) => x.item);
            const study = plan.on(key);
            const exam = plan.exam?.day === key;
            return (
              <li key={key} className={`panel${key === today ? " today" : ""}`} aria-current={key === today ? "date" : undefined}>
                <h2>
                  <b>{show(d, { day: "numeric" })}</b> {key === today ? "Today" : show(d, { weekday: "long" })}
                </h2>
                <div>
                  {exam && <p className="exam-flag">Exam day</p>}
                  {study.title && <p className="sub">{study.title}</p>}
                  <ul className="study">
                    {study.tasks.map((t, i) => (
                      <li key={i} className={t.done ? "fed" : undefined}>
                        <span className="name">{t.name}</span>
                        {t.done && <span className="sr">, done</span>}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>{items.length ? <ComingUp bare groups={[{ name: key, items }]} /> : <p className="sub">Nothing due</p>}</div>
              </li>
            );
          })}
        </ol>
        {thisWeek && (
          <Cover what="Sleep is covered." empty={!lastNights(sleep, now, 7).some((n) => n.minutes)}>
            <SleepWeek nights={lastNights(sleep, now, 7)} />
          </Cover>
        )}
        {anytime.length > 0 && (
          <section className="panel week-extra" aria-labelledby="anyH">
            <h2 id="anyH">Anytime</h2>
            <ComingUp bare groups={[{ name: "anytime", items: anytime }]} />
          </section>
        )}
      </main>
      </Suspense>
    </>
  );
}
