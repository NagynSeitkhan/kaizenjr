import { randomBytes } from "node:crypto";
import { revalidateTag, unstable_cache } from "next/cache";
import { cache } from "react";
import { prisma } from "@course-dashboard/db";
import { dayKey } from "@/lib/items";
import { secureCompare } from "@/lib/session";

// The private link for your iPhone. Shortcuts and widgets can't log in, so the
// key in the link is what lets them in. It can only do what app/api/phone does:
// say when Sleep Focus goes on and off, which app opens and that there's a screenshot, add steps and payments, and
// read what the widget shows. It can't read payments.
const KEY = "phoneKey";
const HEARD = "phoneHeard";
export interface Heard {
  what: (typeof ALL)[number];
  at: string;
  said: string;
}

const ALL = ["sleep", "wake", "widget", "steps", "pay", "kaspi", "bank", "shot"] as const;
const save = (key: string, value: string) => prisma.setting.upsert({ where: { key }, create: { key, value }, update: { value } });

export const getPhone = cache(async () => {
  const rows = await prisma.setting.findMany({ where: { key: { in: [KEY, ...ALL.map((w) => `${HEARD}-${w}`)] } } });
  const get = (key: string) => rows.find((r) => r.key === key)?.value;
  const heard = (what: Heard["what"]): Heard | null => JSON.parse(get(`${HEARD}-${what}`) ?? "null");
  return { key: get(KEY) ?? null, sleep: heard("sleep"), wake: heard("wake"), widget: heard("widget"), steps: heard("steps"), pay: heard("pay"), kaspi: heard("kaspi"), bank: heard("bank"), shot: heard("shot") };
});
// From the cache like lib/live.ts, so the widget doesn't wake the database each time.
const currentKey = unstable_cache(async () => (await prisma.setting.findUnique({ where: { key: KEY } }))?.value ?? null, [KEY], { tags: [KEY] });
export async function isPhone(key: string): Promise<boolean> {
  const mine = await currentKey();
  return !!mine && secureCompare(key, mine);
}
export async function newPhoneKey() {
  await save(KEY, randomBytes(24).toString("base64url"));
  revalidateTag(KEY);
}
export async function forgetPhone() {
  await prisma.setting.deleteMany({ where: { key: { in: [KEY, ...ALL.map((w) => `${HEARD}-${w}`)] } } });
  revalidateTag(HEARD);
  revalidateTag(KEY);
}
export async function heardFrom(what: Heard["what"], said: string) {
  await save(`${HEARD}-${what}`, JSON.stringify({ what, at: new Date().toISOString(), said }));
  if (what === "steps") revalidateTag(HEARD);
}
// What it said last, if that's less than a minute ago and there's nothing new. From the cache, so asking costs nothing.
const QUIET = 60 * 1000;
const lastSteps = unstable_cache(async () => (await prisma.setting.findUnique({ where: { key: `${HEARD}-steps` } }))?.value ?? null, [HEARD], { tags: [HEARD] });
export async function justHeard(what: "steps", steps: number | null): Promise<string | null> {
  const last: Heard | null = JSON.parse((await lastSteps()) ?? "null");
  const ago = last && last.what === what ? Date.now() - Date.parse(last.at) : Infinity;
  if (!last || steps === null || ago < 0 || ago > QUIET || dayKey(new Date(last.at)) !== dayKey(new Date())) return null;
  const known = /^([\d,]+) steps today/.exec(last.said)?.[1].replace(/,/g, "");
  return known && Math.round(steps) <= Number(known) ? last.said : null;
}
