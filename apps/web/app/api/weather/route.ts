import { NextResponse } from "next/server";
import { AIR_URL, readAir } from "@/lib/air";
import { ask, kept } from "@/lib/outside";
import { WEATHER_URL, readWeather } from "@/lib/weather";

export const dynamic = "force-dynamic";

// The browser keeps the answer for 10 minutes. Without one, the sky just shows no weather.
// The air changes slowly and is kept for half an hour. When it's missing, nobody wears a mask.
export async function GET() {
  try {
    const [r, air] = await Promise.all([
      fetch(WEATHER_URL, { cache: "no-store", signal: AbortSignal.timeout(6000) }),
      kept("air", 1800, async () => readAir(await ask(AIR_URL, 4000).then((a) => a.json()))),
    ]);
    const weather = r.ok ? readWeather(await r.json()) : null;
    if (weather) return NextResponse.json({ ...weather, air }, { headers: { "Cache-Control": "private, max-age=600" } });
  } catch {}
  return NextResponse.json(null, { headers: { "Cache-Control": "no-store" } });
}
