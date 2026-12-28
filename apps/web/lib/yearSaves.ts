import { prisma } from "@course-dashboard/db";
import { readMonth, rowOf, type Tile } from "@/lib/year";

export async function getYear(year: number): Promise<Record<string, Tile>> {
  const rows = await prisma.funSave.findMany({ where: { key: { startsWith: `year-${year}-` } }, select: { value: true } });
  return Object.assign({}, ...rows.map((r) => readMonth(JSON.parse(r.value)).days));
}
export async function getTile(day: string): Promise<Tile | null> {
  const row = await prisma.funSave.findUnique({ where: { key: rowOf(day) }, select: { value: true } });
  return row ? (readMonth(JSON.parse(row.value)).days[day] ?? null) : null;
}
