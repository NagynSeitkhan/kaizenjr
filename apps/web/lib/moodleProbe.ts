import { NextResponse } from "next/server";

// Temporary: finds out whether Vercel's servers can reach Moodle at all.
// Opens only Moodle's public login page - no calendar link, no personal data.
export async function probeMoodle() {
  const started = Date.now();
  let result: string;
  let ok = false;
  try {
    const res = await fetch("https://moodle.nu.edu.kz/login/index.php", {
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });
    const isMoodle = /moodle/i.test(await res.text());
    ok = res.ok && isMoodle;
    result = `${res.status}${isMoodle ? "" : ", but not a Moodle page"}`;
  } catch (err) {
    const e = err as Error & { cause?: { code?: string } };
    result = e.name === "TimeoutError" ? "no answer" : (e.cause?.code ?? e.name);
  }
  return NextResponse.json(
    { ok, result, seconds: Math.round((Date.now() - started) / 100) / 10, region: process.env.VERCEL_REGION ?? "local" },
    { headers: { "Cache-Control": "no-store" } }
  );
}
