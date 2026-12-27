import { randomUUID } from "node:crypto";
import { prisma, Prisma } from "@course-dashboard/db";
import { currencyOf, money, toNumber } from "@/lib/amounts";
import { dayKey } from "@/lib/items";
import { isSteps, kmOf, heardSteps, journey, readWalk, STEPS, WALKERS } from "@/lib/walk";
import { judge, kindFor, MONEY, MOST, paid, readMoney, type Payment } from "@/lib/spending";

// What your iPhone sends by itself: steps, and payments with Apple Pay. It says a
// sentence back, or throws a Sorry with what's wrong.
export class Sorry extends Error {}

// A change to a save that an open page may be changing at the same moment.
async function edit<T>(key: string, read: (x: unknown) => T, change: (x: T) => T): Promise<T> {
  for (let i = 0; i < 6; i++) {
    const row = await prisma.funSave.findUnique({ where: { key } });
    const old = read(row && JSON.parse(row.value));
    const next = change(old);
    if (next === old) return old;
    const value = JSON.stringify(next);
    if (row) {
      const { count } = await prisma.funSave.updateMany({ where: { key, version: row.version }, data: { value, version: { increment: 1 } } });
      if (count) return next;
    } else
      try {
        await prisma.funSave.create({ data: { key, value } });
        return next;
      } catch (err) {
        if (!(err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002")) throw err;
      }
  }
  throw new Error(`"${key}" kept changing`);
}
const text = (x: unknown) => (typeof x === "string" || typeof x === "number" ? String(x).replace(/[\s\u00a0\u202f]+/g, " ").trim().slice(0, 200) : "");

export const stepsIn = (body: Record<string, unknown>) => toNumber(text(body.steps));
export async function addSteps(body: Record<string, unknown>, now: number): Promise<string> {
  const steps = stepsIn(body);
  if (steps === null) throw new Sorry("No steps came with it. Check that the key is called steps and its value is the sum.");
  if (!isSteps(steps)) throw new Sorry("That's too many steps for one day, so they aren't counted.");
  const today = dayKey(new Date(now));
  const walk = await edit(STEPS, readWalk, (w) => ((w.days[today] ?? -1) >= Math.round(steps) ? w : heardSteps(today, steps)(w)));
  const { next, left } = journey(walk, today);
  return `${walk.days[today].toLocaleString("en-US")} steps today, that's ${(kmOf(walk.days[today]) * WALKERS).toFixed(1)} km for the squad. ${next ? `${Math.ceil(left)} km to ${next.name}.` : "You're in Seoul!"}`;
}

const AGAIN = 90 * 1000; // the phone sometimes says the same payment twice
export async function addPayment(body: Record<string, unknown>, now: number): Promise<string> {
  const said = text(body.amount);
  const amount = toNumber(said);
  if (!amount || amount > 1e9) throw new Sorry("No amount came with it, so nothing was saved. You can add it by hand on the Money page.");
  const name = text(body.shop).slice(0, 60) || "Apple Pay";
  const cur = currencyOf(said);
  let twice = false;
  let mine: Payment | null = null;
  await edit(MONEY, readMoney, (m) => {
    twice = m.list.some((p) => p.phone && p.amount === amount && p.cur === cur && p.name === name && Math.abs(now - p.at) < AGAIN);
    if (twice) return m;
    if (m.list.length >= MOST) throw new Sorry("The list is full.");
    mine = { id: randomUUID().slice(0, 13), at: now, day: dayKey(new Date(now)), name, amount, cur, way: "spent", kind: kindFor(name, m.list), phone: true };
    return paid(mine)(m);
  });
  return twice || !mine ? "Already saved." : `Saved: ${money(amount, cur)} at ${name}. Bun says: ${judge(mine)}`;
}
