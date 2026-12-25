import { NextResponse } from "next/server";
import { WEATHER_URL, readWeather } from "@/lib/weather";

export const dynamic = "force-dynamic";

// The browser keeps the answer for 10 minutes. Without one, the sky just shows no weather.
export async function GET() {
  try {
    const r = await fetch(WEATHER_URL, { cache: "no-store", signal: AbortSignal.timeout(6000) });
    const weather = r.ok ? readWeather(await r.json()) : null;
    if (weather) return NextResponse.json(weather, { headers: { "Cache-Control": "private, max-age=600" } });
  } catch {}
  return NextResponse.json(null, { headers: { "Cache-Control": "no-store" } });
}
