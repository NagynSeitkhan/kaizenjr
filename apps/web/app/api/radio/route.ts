import { NextResponse } from "next/server";
import { getStations } from "@/lib/farNews";

export const dynamic = "force-dynamic";

// Which stations are on the air, and where their sound comes from.
export async function GET() {
  const stations = await getStations();
  return NextResponse.json(stations, { status: stations ? 200 : 503, headers: { "Cache-Control": stations ? "private, max-age=1800" : "no-store" } });
}
