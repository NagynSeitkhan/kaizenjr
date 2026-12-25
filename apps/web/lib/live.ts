import { revalidateTag, unstable_cache } from "next/cache";
import { prisma } from "@course-dashboard/db";

// Open pages ask every few seconds if another device changed something. The
// answer comes from Vercel's cache, and only a change makes it read the database
// again. Otherwise an open tab would keep the free database awake all day.
export const PET = "live-pet";
export const LIST = "live-list";

const petVersion = unstable_cache(
  async () => (await prisma.funSave.findUnique({ where: { key: "habit-pet" }, select: { version: true } }))?.version ?? 0,
  [PET],
  { tags: [PET] }
);
const list = unstable_cache(
  async () => {
    const [deadlines, tasks] = await Promise.all([
      prisma.deadline.findMany({ where: { deletedAt: null, completedAt: { not: null } }, select: { id: true, title: true, completedAt: true }, orderBy: { completedAt: "desc" }, take: 5 }),
      prisma.task.findMany({
        where: { deletedAt: null, sourceType: { not: "SHEET" }, status: { state: "DONE" } },
        select: { id: true, title: true, status: { select: { updatedAt: true } } },
        orderBy: { status: { updatedAt: "desc" } },
        take: 5,
      }),
    ]);
    return {
      stamp: Date.now(), // a new one after every change
      done: [...deadlines.map((d) => ({ id: d.id, title: d.title, at: d.completedAt!.getTime() })), ...tasks.map((t) => ({ id: t.id, title: t.title, at: t.status!.updatedAt.getTime() }))],
    };
  },
  [LIST],
  { tags: [LIST] }
);

export async function getLive() {
  const [pet, changes] = await Promise.all([petVersion(), list()]);
  return { pet, list: changes };
}
export const petChanged = () => revalidateTag(PET);
export const listChanged = () => revalidateTag(LIST);
