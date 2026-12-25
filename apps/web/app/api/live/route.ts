import { NextResponse } from "next/server";
import { getLive } from "@/lib/live";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(await getLive(), { headers: { "Cache-Control": "no-store" } });
}
