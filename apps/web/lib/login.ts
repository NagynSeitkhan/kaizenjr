import { createHmac } from "node:crypto";
import { prisma, Prisma } from "@course-dashboard/db";

// Slows down password guessing. Every try is counted before the password is
// checked, so many at once can't slip through, and only a right one clears the
// count. Devices that are already logged in don't come here at all.
const KEY = "loginTries";
const MINUTE = 60_000;
const EACH = { tries: 5, ms: 15 * MINUTE }; // from one address
const ALL = { tries: 50, ms: 60 * MINUTE }; // from everywhere, for someone who keeps changing address

type Tries = Record<string, number[]>; // when each address tried

// Vercel sets this header itself, so a visitor can't make one up. IPv6 users get
// a whole block of addresses, so the block counts as one. Only a scrambled
// version is saved.
function addressOf(headers: Headers): string {
  let ip = headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  if (ip.includes(":") && !ip.includes(".")) {
    const [left, right = ""] = ip.split("::");
    const a = left.split(":").filter(Boolean);
    const b = right.split(":").filter(Boolean);
    ip = [...a, ...Array<string>(Math.max(0, 8 - a.length - b.length)).fill("0"), ...b].slice(0, 4).join(":");
  }
  return createHmac("sha256", process.env.APP_ENCRYPTION_KEY ?? "").update(ip).digest("base64url").slice(0, 16);
}

// How long until there's room for one more try.
const waitFor = (times: number[], { tries, ms }: typeof EACH, now: number) => {
  const recent = times.filter((t) => t > now - ms).sort((a, b) => a - b);
  return recent.length < tries ? 0 : recent[recent.length - tries] + ms - now;
};

async function change(edit: (tries: Tries) => Tries | null): Promise<boolean> {
  for (let i = 0; i < 20; i++) {
    const old = (await prisma.setting.findUnique({ where: { key: KEY } }))?.value;
    const next = edit(old ? JSON.parse(old) : {});
    if (!next) return true;
    const value = JSON.stringify(next);
    if (old !== undefined) {
      // Only if nobody else counted a try in between.
      if ((await prisma.setting.updateMany({ where: { key: KEY, value: old }, data: { value } })).count) return true;
    } else {
      try {
        await prisma.setting.create({ data: { key: KEY, value } });
        return true;
      } catch (err) {
        if (!(err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002")) throw err;
      }
    }
  }
  return false;
}

// Minutes to wait, or 0 if this try may go ahead.
export async function countTry(headers: Headers): Promise<number> {
  const who = addressOf(headers);
  let wait = 0;
  const counted = await change((tries) => {
    const now = Date.now();
    wait = Math.max(waitFor(tries[who] ?? [], EACH, now), waitFor(Object.values(tries).flat(), ALL, now));
    if (wait) return null;
    const kept = Object.entries(tries).map(([k, times]) => [k, times.filter((t) => t > now - ALL.ms)] as const);
    const next: Tries = Object.fromEntries(kept.filter(([, times]) => times.length));
    next[who] = [...(next[who] ?? []), now];
    return next;
  });
  return counted ? Math.ceil(wait / MINUTE) : 1; // too many at the same moment to even count
}

export async function forgetTries(headers: Headers) {
  const who = addressOf(headers);
  await change((tries) => (tries[who] ? Object.fromEntries(Object.entries(tries).filter(([k]) => k !== who)) : null));
}
