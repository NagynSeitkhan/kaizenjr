import { NextRequest, NextResponse } from "next/server";
import { isApp } from "@/lib/apps";
import { dayKey } from "@/lib/items";
import { listChanged } from "@/lib/live";
import { heardFrom, isPhone, justHeard } from "@/lib/phone";
import { addPayment, addSteps, appNews, bankNews, shotNews, Sorry, stepsIn } from "@/lib/phoneNews";
import { fellAsleep, wokeUp } from "@/lib/sleep";
import { widgetFacts } from "@/lib/widget";

export const dynamic = "force-dynamic";

// Public in middleware.ts, because an iPhone's shortcuts and widgets can't log
// in: the key in the address decides. Sleep, wake and the apps change something and are
// still a GET, so in Shortcuts you only have to paste the link.
export async function GET(_req: NextRequest, { params }: { params: Promise<{ key: string; what: string }> }) {
  const { key, what } = await params;
  const headers = { "Cache-Control": "no-store" };
  if (!(await isPhone(key))) return new NextResponse("This link doesn't work anymore. Get a new one in Settings.", { status: 404, headers });
  if (what === "widget") return NextResponse.json(await widgetFacts(dayKey(new Date())), { headers });
  if (what === "steps" || what === "pay" || what === "kaspi" || what === "bank") return new NextResponse("The link works. Now set Method to POST and add the fields.", { headers });
  const [, app, does] = /^([a-z]+)-(open|close)$/.exec(what) ?? [];
  if (isApp(app)) return new NextResponse(await appNews(app, does === "open", Date.now()), { headers: { ...headers, "Content-Type": "text/plain; charset=utf-8" } });
  if (what === "screenshot") {
    const said = await shotNews(Date.now());
    await heardFrom("shot", said);
    return new NextResponse(said, { headers: { ...headers, "Content-Type": "text/plain; charset=utf-8" } });
  }
  if (what !== "sleep" && what !== "wake") return new NextResponse("Unknown link", { status: 404, headers });
  const said = await (what === "sleep" ? fellAsleep : wokeUp)(Date.now());
  await heardFrom(what, said);
  listChanged(); // so an open page shows the new hours
  return new NextResponse(said, { headers: { ...headers, "Content-Type": "text/plain; charset=utf-8" } });
}
// Steps, payments and messages from a bank bring something along, as the "Request Body" of the shortcut.
export async function POST(req: NextRequest, { params }: { params: Promise<{ key: string; what: string }> }) {
  const { key, what } = await params;
  const say = (text: string, status = 200) => new NextResponse(text, { status, headers: { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" } });
  if (!(await isPhone(key))) return say("This link doesn't work anymore. Get a new one in Settings.", 404);
  if (what !== "steps" && what !== "pay" && what !== "kaspi" && what !== "bank") return say("Unknown link", 404);
  const text = await req.text();
  if (text.length > 4000) return say("Too long", 413);
  let body: Record<string, unknown>;
  try {
    const x: unknown = req.headers.get("content-type")?.includes("form-urlencoded") ? Object.fromEntries(new URLSearchParams(text)) : JSON.parse(text);
    if (!x || typeof x !== "object" || Array.isArray(x)) throw new Error("Not fields");
    body = Object.fromEntries(Object.entries(x).map(([k, v]) => [k.trim().toLowerCase(), v]));
  } catch {
    return say("Set Request Body to JSON and add the fields.", 400);
  }
  try {
    if (what === "kaspi" || what === "bank") {
      const news = await bankNews(what, body, Date.now());
      if (!news) return say("That was a sign-in code. It wasn’t kept.");
      await heardFrom(what, news.note);
      return say(news.said);
    }
    // Opening an app sends the steps, which can be twice in a few seconds. The same number again doesn't need the database.
    const known = what === "steps" ? await justHeard("steps", stepsIn(body)) : null;
    if (known) return say(known);
    const said = await (what === "steps" ? addSteps : addPayment)(body, Date.now());
    await heardFrom(what, said);
    return say(said);
  } catch (err) {
    if (!(err instanceof Sorry)) throw err;
    await heardFrom(what, err.message);
    return say(err.message, 400);
  }
}
// Next.js would answer HEAD by running GET, and just looking at a link shouldn't put anyone to bed.
export const HEAD = () => new NextResponse(null, { status: 405 });
