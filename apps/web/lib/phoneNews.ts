import { randomUUID } from "node:crypto";
import { currencyOf, money, toNumber } from "@/lib/amounts";
import { APPS, closed, heardApp, opened, readApps, type App } from "@/lib/apps";
import { dayKey } from "@/lib/items";
import { editSave } from "@/lib/saves";
import { isSteps, kmOf, heardSteps, journey, readWalk, STEPS, WALKERS } from "@/lib/walk";
import { judge, kindFor, MONEY, MOST, paid, readMoney, type Payment } from "@/lib/spending";

// What your iPhone sends by itself: steps, payments with Apple Pay, and which app you open. It says a
// sentence back, or throws a Sorry with what's wrong.
export class Sorry extends Error {}

const text = (x: unknown) => (typeof x === "string" || typeof x === "number" ? String(x).replace(/[\s\u00a0\u202f]+/g, " ").trim().slice(0, 200) : "");

export const stepsIn = (body: Record<string, unknown>) => toNumber(text(body.steps));
export async function addSteps(body: Record<string, unknown>, now: number): Promise<string> {
  const steps = stepsIn(body);
  if (steps === null) throw new Sorry("No steps came with it. Check that the key is called steps and its value is the sum.");
  if (!isSteps(steps)) throw new Sorry("That's too many steps for one day, so they aren't counted.");
  const today = dayKey(new Date(now));
  const walk = await editSave(STEPS, readWalk, (w) => ((w.days[today] ?? -1) >= Math.round(steps) ? w : heardSteps(today, steps)(w)));
  const { next, left } = journey(walk, today);
  return `${walk.days[today].toLocaleString("en-US")} steps today, that's ${(kmOf(walk.days[today]) * WALKERS).toFixed(1)} km for the squad. ${next ? `${Math.ceil(left)} km to ${next.name}.` : "You're in Seoul!"}`;
}

// "instagram-open" and "instagram-close". The links have no fields, so there's nothing to set up wrong.
export async function appNews(app: App, opens: boolean, now: number): Promise<string> {
  const dayOf = (ms: number) => dayKey(new Date(ms));
  const s = await editSave(APPS, readApps, (opens ? opened : closed)(app, now, dayOf));
  return heardApp(s, app, dayOf(now));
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
  await editSave(MONEY, readMoney, (m) => {
    twice = m.list.some((p) => p.phone && p.amount === amount && p.cur === cur && p.name === name && Math.abs(now - p.at) < AGAIN);
    if (twice) return m;
    if (m.list.length >= MOST) throw new Sorry("The list is full.");
    mine = { id: randomUUID().slice(0, 13), at: now, day: dayKey(new Date(now)), name, amount, cur, way: "spent", kind: kindFor(name, m.list), phone: true };
    return paid(mine)(m);
  });
  return twice || !mine ? "Already saved." : `Saved: ${money(amount, cur)} at ${name}. Bun says: ${judge(mine)}`;
}
