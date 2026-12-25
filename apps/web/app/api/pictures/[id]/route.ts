import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@course-dashboard/db";

export const dynamic = "force-dynamic";

// Private pictures for essays and albums (lib/pictures.ts). Each is one FunSave
// row, named "pic-..." so it can't be mistaken for a page's save. They never
// change, so a browser can keep them. Behind the login like everything else.
const MAX_BYTES = 1_500_000;
const isId = (id: string) => /^[a-z0-9]{8,30}$/.test(id);
const isJpeg = (b: Buffer) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;

type Params = { params: Promise<{ id: string }> };
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const row = isId(id) ? await prisma.funSave.findUnique({ where: { key: `pic-${id}` } }) : null;
  if (!row) return fail("No such picture", 404);
  return new NextResponse(new Uint8Array(Buffer.from(JSON.parse(row.value).jpeg, "base64")), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  });
}

export async function PUT(req: NextRequest, { params }: Params) {
  const { id } = await params;
  if (!isId(id)) return fail("Bad name", 400);
  const bytes = Buffer.from(await req.arrayBuffer());
  if (bytes.length > MAX_BYTES) return fail("Too big", 413);
  if (!isJpeg(bytes)) return fail("Not a JPEG", 400);
  const value = JSON.stringify({ jpeg: bytes.toString("base64") });
  await prisma.funSave.upsert({ where: { key: `pic-${id}` }, create: { key: `pic-${id}`, value }, update: { value } });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  if (!isId(id)) return fail("Bad name", 400);
  await prisma.funSave.deleteMany({ where: { key: `pic-${id}` } });
  return NextResponse.json({ ok: true });
}
