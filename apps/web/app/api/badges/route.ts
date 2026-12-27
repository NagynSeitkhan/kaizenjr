import { NextRequest, NextResponse } from "next/server";
import { findBadges } from "@/lib/badgeCheck";

export const dynamic = "force-dynamic";

// "Did I find something?" Today asks this once when it opens. The browser already knows
// the weather, so it sends that along.
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { temp?: unknown; wind?: unknown; snowing?: unknown; did?: unknown } | null;
  const num = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : null);
  const found = await findBadges(new Date(), { temp: num(body?.temp), wind: num(body?.wind) ?? 0, snowing: body?.snowing === true }, typeof body?.did === "string" ? body.did : "");
  return NextResponse.json({ found: found.map(({ id, name }) => ({ id, name })) }, { headers: { "Cache-Control": "no-store" } });
}
