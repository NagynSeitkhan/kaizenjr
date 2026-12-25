import { NextRequest, NextResponse } from "next/server";
import { dayKey } from "@/lib/items";
import { listChanged } from "@/lib/live";
import { heardFrom, isPhone } from "@/lib/phone";
import { fellAsleep, wokeUp } from "@/lib/sleep";
import { widgetFacts } from "@/lib/widget";

export const dynamic = "force-dynamic";

// Public in middleware.ts, because an iPhone's shortcuts and widgets can't log
// in: the key in the address decides. Sleep and wake change something and are
// still a GET, so in Shortcuts you only have to paste the link.
export async function GET(_req: NextRequest, { params }: { params: Promise<{ key: string; what: string }> }) {
  const { key, what } = await params;
  const headers = { "Cache-Control": "no-store" };
  if (!(await isPhone(key))) return new NextResponse("This link doesn't work anymore. Get a new one in Settings.", { status: 404, headers });
  if (what === "widget") return NextResponse.json(await widgetFacts(dayKey(new Date())), { headers });
  if (what !== "sleep" && what !== "wake") return new NextResponse("Unknown link", { status: 404, headers });
  const said = await (what === "sleep" ? fellAsleep : wokeUp)(Date.now());
  await heardFrom(what, said);
  listChanged(); // so an open page shows the new hours
  return new NextResponse(said, { headers: { ...headers, "Content-Type": "text/plain; charset=utf-8" } });
}
// Next.js would answer HEAD by running GET, and just looking at a link shouldn't put anyone to bed.
export const HEAD = () => new NextResponse(null, { status: 405 });
