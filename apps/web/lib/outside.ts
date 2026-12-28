import { unstable_cache } from "next/cache";

// For everything that comes from other sites and isn't in the database.
export async function ask(url: string, wait = 7000) {
  const r = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(wait), headers: { "User-Agent": "Mozilla/5.0 (compatible; personal-dashboard)" } });
  if (!r.ok) throw new Error(`${new URL(url).hostname} said ${r.status}`);
  return r;
}
// Kept for some time, and never older than that: the time is a part of the name, so an
// old answer can't come back after a night. When somebody doesn't answer, it waits a few
// minutes before asking again, so the page stays quick.
const failed = new Map<string, number>();
export async function kept<T>(name: string, seconds: number, get: () => Promise<T>): Promise<T | null> {
  if (Date.now() - (failed.get(name) ?? 0) < 5 * 60_000) return null;
  try {
    return await unstable_cache(get, [name, String(Math.floor(Date.now() / 1000 / seconds))], { revalidate: seconds * 2 })();
  } catch (e) {
    failed.set(name, Date.now());
    console.error(`${name}: ${e instanceof Error ? e.message : "failed"}`);
    return null;
  }
}
