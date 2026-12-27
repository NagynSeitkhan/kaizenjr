import { prisma } from "@course-dashboard/db";
import { formatUserDateTime } from "@course-dashboard/shared";
import { Notice } from "@/components/Notice";
import { Hide } from "@/components/Brutal";
import { Scene } from "@/components/Scene";

export const dynamic = "force-dynamic";

const RETENTION_DAYS = 30;

export default async function TrashPage({
  searchParams,
}: {
  searchParams: Promise<{ restored?: string; purged?: string }>;
}) {
  const params = await searchParams;

  const [notes, tasks, deadlines] = await Promise.all([
    prisma.note.findMany({ where: { deletedAt: { not: null } }, orderBy: { deletedAt: "desc" } }),
    prisma.task.findMany({ where: { deletedAt: { not: null } }, orderBy: { deletedAt: "desc" } }),
    prisma.deadline.findMany({ where: { deletedAt: { not: null } }, orderBy: { deletedAt: "desc" } }),
  ]);

  const lists = [
    {
      name: "Notes",
      path: "/api/notes",
      items: notes.map((n) => ({
        id: n.id,
        title: `${n.category}: ${n.content.length > 80 ? `${n.content.slice(0, 80)}…` : n.content}`,
        deletedAt: n.deletedAt!,
      })),
    },
    { name: "Tasks", path: "/api/tasks", items: tasks.map((t) => ({ id: t.id, title: t.title, deletedAt: t.deletedAt! })) },
    { name: "Deadlines", path: "/api/deadlines", items: deadlines.map((d) => ({ id: d.id, title: d.title, deletedAt: d.deletedAt! })) },
  ].filter((l) => l.items.length);

  return (
    <>
      <Scene title="Trash" sub={`Kept for ${RETENTION_DAYS} days, then deleted for good.`} />
      <main className="wrap stack">
        {params.restored && <Notice text="Restored." />}
        {params.purged && <Notice text="Deleted for good." />}
        {!lists.length && <p className="aside">Trash is empty.</p>}
        {lists.map((list) => (
          <section key={list.name} className="panel">
            <h2>{list.name}</h2>
            <ul>
              {list.items.map((item) => (
                <li key={item.id} className="item plain-item">
                  <div>
                    <span className="name">
                      <Hide>{item.title}</Hide>
                    </span>
                    <span className="meta">Deleted {formatUserDateTime(item.deletedAt)}</span>
                  </div>
                  <div className="pair">
                    <form method="POST" action={`${list.path}/${item.id}/restore`}>
                      <button className="small">Restore</button>
                    </form>
                    <form method="POST" action={`${list.path}/${item.id}/purge`}>
                      <button className="small wrong">Delete forever</button>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
    </>
  );
}
