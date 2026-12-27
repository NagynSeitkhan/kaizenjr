import { prisma } from "@course-dashboard/db";
import { formatUserDateTime, USER_TIMEZONE } from "@course-dashboard/shared";
import { Notice } from "@/components/Notice";
import { Hide } from "@/components/Brutal";
import { Scene } from "@/components/Scene";

export const dynamic = "force-dynamic";

interface HistoryItem {
  id: string;
  type: "deadline" | "task";
  title: string;
  context: string | null;
  courseName: string | null;
  courseColor: string | null;
  doneAt: Date;
}

// Buckets a date into its Monday-start week, in Astana local calendar terms
// - deliberately not timezone-precise beyond that, since this only drives a
// human-readable "Sep 15 – Sep 21" label, not any scheduling decision.
function weekBucket(date: Date): { key: string; label: string } {
  const dateStr = new Intl.DateTimeFormat("en-CA", { timeZone: USER_TIMEZONE }).format(date);
  const [y, m, d] = dateStr.split("-").map(Number);
  const asUtc = new Date(Date.UTC(y, m - 1, d));
  const daysSinceMonday = (asUtc.getUTCDay() + 6) % 7;
  const monday = new Date(asUtc);
  monday.setUTCDate(monday.getUTCDate() - daysSinceMonday);
  const sunday = new Date(monday);
  sunday.setUTCDate(sunday.getUTCDate() + 6);

  const fmt = (dt: Date) => dt.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  return { key: monday.toISOString().slice(0, 10), label: `${fmt(monday)} – ${fmt(sunday)}` };
}

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ restored?: string }>;
}) {
  const params = await searchParams;

  const [completedDeadlines, doneTasks] = await Promise.all([
    prisma.deadline.findMany({
      where: { deletedAt: null, completedAt: { not: null } },
      include: { course: true },
      orderBy: { completedAt: "desc" },
      take: 200,
    }),
    prisma.task.findMany({
      where: { deletedAt: null, status: { state: "DONE" } },
      include: { status: true },
      orderBy: { status: { updatedAt: "desc" } },
      take: 200,
    }),
  ]);

  const items: HistoryItem[] = [
    ...completedDeadlines.map((d) => ({
      id: d.id,
      type: "deadline" as const,
      title: d.title,
      context: null,
      courseName: d.course?.name ?? null,
      courseColor: d.course?.color ?? null,
      doneAt: d.completedAt as Date,
    })),
    ...doneTasks.map((t) => ({
      id: t.id,
      type: "task" as const,
      title: t.title,
      context: t.context,
      courseName: null,
      courseColor: null,
      doneAt: t.status?.updatedAt as Date,
    })),
  ].sort((a, b) => b.doneAt.getTime() - a.doneAt.getTime());

  const thisWeekKey = weekBucket(new Date()).key;
  const lastWeekKey = weekBucket(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)).key;

  const groups = new Map<string, { label: string; items: HistoryItem[] }>();
  for (const item of items) {
    const { key, label } = weekBucket(item.doneAt);
    const displayLabel = key === thisWeekKey ? "This week" : key === lastWeekKey ? "Last week" : label;
    if (!groups.has(key)) groups.set(key, { label: displayLabel, items: [] });
    groups.get(key)!.items.push(item);
  }
  const orderedGroups = [...groups.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));

  return (
    <>
      <Scene title="History" sub="Everything you finished." />
      <main className="wrap stack">
        {params.restored && <Notice text="It’s back in Coming up." />}
        {items.length === 0 && <p className="aside">Nothing done yet. Tick something on the front page and it shows up here.</p>}
        {orderedGroups.map(([key, group]) => (
          <section key={key} className="panel">
            <h2>{group.label}</h2>
            <p className="sub">{group.items.length} done</p>
            <ul>
              {group.items.map((item) => (
                <li key={`${item.type}:${item.id}`} className="item plain-item">
                  <div>
                    <span className="name">
                      <Hide>{item.title}</Hide>
                    </span>
                    <span className="meta">
                      {item.courseColor && <b className="course" style={{ background: item.courseColor }} />}
                      {[item.type === "deadline" ? "Deadline" : "Task", item.courseName, `done ${formatUserDateTime(item.doneAt)}`].filter(Boolean).join(", ")}
                    </span>
                    {item.context && (
                      <span className="meta">
                        <Hide>{item.context}</Hide>
                      </span>
                    )}
                  </div>
                  <form method="POST" action={item.type === "deadline" ? `/api/deadlines/${item.id}/uncomplete` : `/api/tasks/${item.id}/reopen`}>
                    <button className="small" aria-label={`Not done: ${item.title}`}>
                      Not done
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
    </>
  );
}
