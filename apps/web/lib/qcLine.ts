import { prisma } from "@course-dashboard/db";
import { dayKey } from "@/lib/items";
import { APPS } from "@/lib/apps";
import { SLEEP } from "@/lib/nights";
import { lineOf, QC_READS, type Line } from "@/lib/qc";
import { STEPS } from "@/lib/walk";

export async function getLine(now: Date): Promise<Line> {
  const rows = await prisma.funSave.findMany({ where: { key: { in: QC_READS } }, select: { key: true, value: true } });
  const of = (key: string) => JSON.parse(rows.find((r) => r.key === key)?.value ?? "null");
  return lineOf({ sleep: of(SLEEP), steps: of(STEPS), apps: of(APPS) }, dayKey(now));
}
