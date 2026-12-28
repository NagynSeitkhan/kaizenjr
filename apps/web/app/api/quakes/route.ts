import { NextResponse } from "next/server";
import { getQuakes } from "@/lib/spaceNews";

export const dynamic = "force-dynamic";

export async function GET() {
  const quakes = await getQuakes();
  return NextResponse.json(quakes, { headers: { "Cache-Control": quakes ? "private, max-age=600" : "no-store" } });
}
