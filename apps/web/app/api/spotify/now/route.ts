import { NextResponse } from "next/server";
import { getNow } from "@/lib/spotify";

export const dynamic = "force-dynamic";
export async function GET() {
  return NextResponse.json(await getNow(), { headers: { "Cache-Control": "no-store" } });
}
