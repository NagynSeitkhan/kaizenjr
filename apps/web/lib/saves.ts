import { prisma } from "@course-dashboard/db";
import type { Saved } from "@/lib/useSave";

// A row of FunSave for the first look of a page. useSave takes it from there.
export async function getSave<T>(key: string, read: (x: unknown) => T): Promise<Saved<T>> {
  const row = await prisma.funSave.findUnique({ where: { key }, select: { version: true, value: true } });
  return { version: row?.version ?? 0, value: read(row ? JSON.parse(row.value) : null) };
}
