import { NextRequest, NextResponse } from "next/server";
import { RANGES, type Range } from "@/lib/music";
import { getTop } from "@/lib/spotify";

export const dynamic = "force-dynamic";
export async function GET(req: NextRequest) {
  const range = req.nextUrl.searchParams.get("range") ?? "";
  if (!Object.hasOwn(RANGES, range)) return NextResponse.json({}, { status: 400 });
  try {
    return NextResponse.json(await getTop(range as Range), { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[spotify] top:", err instanceof Error ? err.message || err.constructor.name : "failed");
    return NextResponse.json({}, { status: 502 });
  }
}
