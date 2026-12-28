import { NextRequest, NextResponse } from "next/server";
import { dayKey } from "@/lib/items";
import { editSave } from "@/lib/saves";
import { FIRST, isReal, isTile, NOTE, readMonth, rowOf } from "@/lib/year";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ day: string }> };
const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const allowed = (day: string) => isReal(day) && Number(day.slice(0, 4)) >= FIRST && day <= dayKey(new Date());

// One tile. The photo itself never comes here, the browser makes the tile.
export async function PUT(req: NextRequest, { params }: Params) {
  const { day } = await params;
  if (!allowed(day)) return reply({ error: "That day can’t have a photo" }, 400);
  const body = (await req.json().catch(() => null)) as { p?: unknown; note?: unknown } | null;
  const p = body?.p;
  if (!isTile(p)) return reply({ error: "Not a tile" }, 400);
  const note = typeof body?.note === "string" ? body.note.trim().slice(0, NOTE) : "";
  await editSave(rowOf(day), readMonth, (s) => ({ v: 1 as const, days: { ...s.days, [day]: { p, ...(note && { note }) } } }));
  return reply({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { day } = await params;
  if (!allowed(day)) return reply({ error: "Unknown day" }, 400);
  await editSave(rowOf(day), readMonth, (s) => {
    const { [day]: gone, ...days } = s.days;
    return gone ? { v: 1 as const, days } : s;
  });
  return reply({ ok: true });
}
