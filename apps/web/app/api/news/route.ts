import { NextResponse, type NextRequest } from "next/server";
import { MOST, realTopic } from "@/lib/news";
import { getNews } from "@/lib/newsFeeds";

export const dynamic = "force-dynamic";

// A POST, so your own words don't end up in an address.
export async function POST(req: NextRequest) {
  const text = await req.text();
  let topics: unknown = null;
  try {
    topics = text.length < 5000 ? JSON.parse(text)?.topics : null;
  } catch {}
  if (!Array.isArray(topics)) return NextResponse.json({ error: "Which topics?" }, { status: 400 });
  const real = [...new Set(topics.slice(0, MOST).map(realTopic).filter((t) => t !== null))];
  return NextResponse.json(await getNews(real), { headers: { "Cache-Control": "no-store" } });
}
