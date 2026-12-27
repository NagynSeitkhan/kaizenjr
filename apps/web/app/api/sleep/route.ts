import { NextRequest, NextResponse } from "next/server";
import { sayFell } from "@/lib/sleep";

// "I fell asleep in an hour", from Today.
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { fell?: unknown } | null;
  const ok = await sayFell(body?.fell, new Date());
  return NextResponse.json({ ok }, { status: ok ? 200 : 400 });
}
