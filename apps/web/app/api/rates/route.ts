import { NextResponse, type NextRequest } from "next/server";
import { getDayRates } from "@/lib/farNews";
import { dayKey } from "@/lib/items";

export const dynamic = "force-dynamic";

// Tenge for one of each foreign money, on the days you ask for: ?days=2026-12-29,2026-12-01
// A day without an answer is left out, and the page asks again another time.
const MOST = 12;
export async function GET(req: NextRequest) {
  const today = dayKey(new Date());
  const days = [...new Set((req.nextUrl.searchParams.get("days") ?? "").split(","))].filter((d) => /^20\d\d-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d)) && d <= today).slice(0, MOST);
  const found = await Promise.all(days.map(async (d) => [d, await getDayRates(d)] as const));
  return NextResponse.json(Object.fromEntries(found.filter(([, one]) => one)), { headers: { "Cache-Control": "no-store" } });
}
