import { NextResponse } from "next/server";
import { getChatter } from "@/lib/chatter";

export const dynamic = "force-dynamic";

// What happened since the page was loaded, for the group chat.
export async function GET() {
  const { facts } = await getChatter();
  return NextResponse.json(facts, { headers: { "Cache-Control": "no-store" } });
}
