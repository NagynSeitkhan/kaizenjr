import { NextResponse } from "next/server";
import { sendBackup } from "@/lib/backup";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Called by Vercel every evening (vercel.json), but it only sends something once
// a week. Asking daily means a failed one is tried again the next day. Public in
// middleware.ts because Vercel has no login cookie. That's fine: the file only
// ever goes to your own chat, and calling this more often sends nothing.
export async function GET() {
  try {
    return NextResponse.json({ ok: true, sent: await sendBackup() });
  } catch (err) {
    console.error("[backup] failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
