import { NextRequest, NextResponse } from "next/server";
import { dayKey } from "@/lib/items";
import { drawPostcard, getWeek, sendPostcard, sundayOf } from "@/lib/postcard";
import { redirectAfterAction } from "@/lib/redirect";

export const dynamic = "force-dynamic";

// This week so far, for the Numbers page.
export async function GET() {
  const png = await drawPostcard(await getWeek(sundayOf(dayKey(new Date()))));
  return new NextResponse(new Uint8Array(png), { headers: { "Content-Type": "image/png", "Cache-Control": "no-store" } });
}
// The "Send it to Telegram now" button.
export async function POST(req: NextRequest) {
  try {
    await sendPostcard({ now: true });
    return redirectAfterAction(new URL("/numbers?sent=1", req.url));
  } catch (err) {
    console.error("[postcard] failed:", err instanceof Error ? err.message : err);
    return redirectAfterAction(new URL(`/numbers?formError=${encodeURIComponent("Telegram didn't take the postcard. Try again in a minute.")}`, req.url));
  }
}
