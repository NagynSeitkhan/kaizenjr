import { NextResponse } from "next/server";
import { syncMoodle } from "@/lib/moodle";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Called by the dashboard itself when its Moodle data is old (components/MoodleRefresh.tsx).
export async function POST() {
  return NextResponse.json(await syncMoodle());
}
