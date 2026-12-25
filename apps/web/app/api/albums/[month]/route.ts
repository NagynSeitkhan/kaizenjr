import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@course-dashboard/db";
import { ALBUM } from "@/lib/albums";

export const dynamic = "force-dynamic";

const LONGEST = { title: 60, line: 300 };

// Saves what you add to a month's album. Only the parts that are sent change.
export async function PUT(req: NextRequest, { params }: { params: Promise<{ month: string }> }) {
  const { month } = await params;
  const body = await req.json().catch(() => null);
  if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(month) || !body || typeof body !== "object") return NextResponse.json({ error: "Expected a month and what changed" }, { status: 400 });

  const next: Record<string, string> = {};
  for (const part of ["title", "line"] as const) if (typeof body[part] === "string") next[part] = body[part].slice(0, LONGEST[part]);
  if (typeof body.pic === "string" && /^([a-z0-9]{8,30})?$/.test(body.pic)) next.pic = body.pic;

  const key = ALBUM + month;
  const gone = await prisma.$transaction(async (db) => {
    const row = await db.funSave.findUnique({ where: { key } });
    const old = row ? JSON.parse(row.value) : {};
    const value = JSON.stringify({ ...old, ...next });
    await db.funSave.upsert({ where: { key }, create: { key, value }, update: { value } });
    return "pic" in next && old.pic && old.pic !== next.pic ? old.pic : null;
  });
  if (gone) await prisma.funSave.deleteMany({ where: { key: `pic-${gone}` } }); // the photo it had before
  return NextResponse.json({ ok: true });
}
