import { randomBytes } from "node:crypto";
import { revalidateTag, unstable_cache } from "next/cache";
import { cache } from "react";
import { prisma } from "@course-dashboard/db";
import { secureCompare } from "@/lib/session";

// The private link for your iPhone. Shortcuts and widgets can't log in, so the
// key in the link is what lets them in. It can only do what app/api/phone does:
// say when Sleep Focus goes on and off, and read what the widget shows.
const KEY = "phoneKey";
const HEARD = "phoneHeard";
export interface Heard {
  what: "sleep" | "wake" | "widget";
  at: string;
  said: string;
}

const save = (key: string, value: string) => prisma.setting.upsert({ where: { key }, create: { key, value }, update: { value } });

export const getPhone = cache(async () => {
  const rows = await prisma.setting.findMany({ where: { key: { in: [KEY, `${HEARD}-sleep`, `${HEARD}-wake`, `${HEARD}-widget`] } } });
  const get = (key: string) => rows.find((r) => r.key === key)?.value;
  const heard = (what: Heard["what"]): Heard | null => JSON.parse(get(`${HEARD}-${what}`) ?? "null");
  return { key: get(KEY) ?? null, sleep: heard("sleep"), wake: heard("wake"), widget: heard("widget") };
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
  await prisma.setting.deleteMany({ where: { key: { in: [KEY, `${HEARD}-sleep`, `${HEARD}-wake`, `${HEARD}-widget`] } } });
  revalidateTag(KEY);
}
export const heardFrom = (what: Heard["what"], said: string) => save(`${HEARD}-${what}`, JSON.stringify({ what, at: new Date().toISOString(), said }));
