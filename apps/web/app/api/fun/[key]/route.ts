import { NextRequest, NextResponse } from "next/server";
import { prisma, Prisma } from "@course-dashboard/db";
import { petChanged } from "@/lib/live";

export const dynamic = "force-dynamic";

// Storage for the pages in public/fun (see public/fun/sync.js). Each page has
// one row holding its whole save as JSON. "version" goes up on every write, and
// a write only succeeds if it was based on the current version, so a device with
// an old copy gets a 409 plus the newer save to merge instead of erasing it.
// Protected by middleware like every other non-public route.
const KEYS = new Set(["habit-pet", "pet-art", "time-capsule", "essays", "speaking", "goals", "words", "mail", "room", "stickers", "chat", "play", "timers", "glow", "talkshow", "fancall", "steps", "money", "layout", "apps", "cookie", "qc", "news", "kazakh", "shots", "won", "puzzle", "jar", "owes", "wants", "songs", "awards", "mood"]);
// Vercel rejects request bodies over 4.5 MB before they reach this code.
const MAX_BYTES = 4_000_000;

type Params = { params: Promise<{ key: string }> };

const reply = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

async function current(key: string) {
  const row = await prisma.funSave.findUnique({ where: { key } });
  return row ? { version: row.version, value: JSON.parse(row.value) } : { version: 0, value: null };
}

export async function GET(req: NextRequest, { params }: Params) {
  const { key } = await params;
  if (!KEYS.has(key)) return reply({ error: "Unknown page" }, 404);

  // Most checks find nothing new, so don't load the whole save for those.
  const since = Number(req.nextUrl.searchParams.get("since"));
  const row = await prisma.funSave.findUnique({ where: { key }, select: { version: true } });
  if (row && row.version === since) return reply({ version: since });
  return reply(await current(key));
}

export async function PUT(req: NextRequest, { params }: Params) {
  const { key } = await params;
  if (!KEYS.has(key)) return reply({ error: "Unknown page" }, 404);

  const text = await req.text();
  if (Buffer.byteLength(text) > MAX_BYTES) return reply({ error: "Too big" }, 413);

  let body: { base?: unknown; value?: unknown } | null;
  try {
    body = JSON.parse(text);
  } catch {
    return reply({ error: "Not JSON" }, 400);
  }
  const base = body?.base;
  const data = body?.value;
  if (!Number.isInteger(base) || (base as number) < 0 || !data || typeof data !== "object" || Array.isArray(data)) {
    return reply({ error: "Expected { base, value }" }, 400);
  }
  // A page left open since before an update drops the parts it doesn't know when it
  // saves. Its "v" is lower than the saved one, so put those parts back.
  const saved = data as Record<string, unknown>;
  const old = (await prisma.funSave.findUnique({ where: { key }, select: { value: true } }))?.value;
  const before: Record<string, unknown> = old ? JSON.parse(old) : {};
  if (Number(before.v ?? 0) > Number(saved.v ?? 0)) for (const k in before) if (!(k in saved)) saved[k] = before[k];
  // The room got bigger in its fourth version, and an old page would put everything back
  // where it was in the small one.
  if (key === "room" && Number(before.v) >= 4 && !(Number(saved.v) >= 4)) Object.assign(saved, { v: before.v, placed: before.placed, months: before.months });
  const value = JSON.stringify(saved);

  if (base === 0) {
    try {
      await prisma.funSave.create({ data: { key, value } });
      if (key === "habit-pet") petChanged();
      return reply({ version: 1 });
    } catch (err) {
      if (!(err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002")) throw err;
      return reply(await current(key), 409);
    }
  }
  const { count } = await prisma.funSave.updateMany({
    where: { key, version: base as number },
    data: { value, version: { increment: 1 } },
  });
  if (count && key === "habit-pet") petChanged();
  return count ? reply({ version: (base as number) + 1 }) : reply(await current(key), 409);
}
