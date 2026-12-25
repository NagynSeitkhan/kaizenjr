import { prisma } from "@course-dashboard/db";
import { GOALS, readBoard } from "@/lib/goals";
import type { Saved } from "@/lib/useBoard";

export async function getBoard(): Promise<Saved> {
  const row = await prisma.funSave.findUnique({ where: { key: GOALS }, select: { version: true, value: true } });
  return row ? { version: row.version, board: readBoard(JSON.parse(row.value)) } : { version: 0, board: { v: 1, list: [] } };
}
