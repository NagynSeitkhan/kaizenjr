import { NextResponse } from "next/server";
import { syncMoodle } from "@/lib/moodle";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Called by Vercel every morning before the Telegram digest (vercel.json), so
// new deadlines are in it even if you haven't opened the dashboard. Public in
// middleware.ts because Vercel has no login cookie. That's fine: it says
// nothing back, and syncMoodle() asks Moodle at most once every 30 minutes.
export async function GET() {
  await syncMoodle();
  return NextResponse.json({ ok: true });
}
