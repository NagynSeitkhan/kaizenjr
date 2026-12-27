import { prisma, Prisma } from "@course-dashboard/db";
import type { Saved } from "@/lib/useSave";

// A row of FunSave for the first look of a page. useSave takes it from there.
export async function getSave<T>(key: string, read: (x: unknown) => T): Promise<Saved<T>> {
  const row = await prisma.funSave.findUnique({ where: { key }, select: { version: true, value: true } });
  return { version: row?.version ?? 0, value: read(row ? JSON.parse(row.value) : null) };
}

// A change to a save that an open page may be changing at the same moment.
export async function editSave<T>(key: string, read: (x: unknown) => T, change: (x: T) => T): Promise<T> {
  for (let i = 0; i < 6; i++) {
    const row = await prisma.funSave.findUnique({ where: { key } });
    const old = read(row && JSON.parse(row.value));
    const next = change(old);
    if (next === old) return old;
    const value = JSON.stringify(next);
    if (row) {
      const { count } = await prisma.funSave.updateMany({ where: { key, version: row.version }, data: { value, version: { increment: 1 } } });
      if (count) return next;
    } else
      try {
        await prisma.funSave.create({ data: { key, value } });
        return next;
      } catch (err) {
        if (!(err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002")) throw err;
      }
  }
  throw new Error(`"${key}" kept changing`);
}
