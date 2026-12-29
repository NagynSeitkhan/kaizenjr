import { randomUUID } from "node:crypto";
import { currencyOf, money, toNumber } from "@/lib/amounts";
import { APPS, closed, heardApp, opened, readApps, type App } from "@/lib/apps";
import { dayKey } from "@/lib/items";
import { NAMELESS_CARD, readBank, readKaspi } from "@/lib/kaspi";
import { editSave } from "@/lib/saves";
import { isSteps, kmOf, heardSteps, journey, readWalk, STEPS, WALKERS } from "@/lib/walk";
import { heardShot, readShots, shot, SHOTS } from "@/lib/shots";
import { judge, kindFor, MONEY, MOST, paid, readMoney, type Payment, type Way } from "@/lib/spending";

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

export async function shotNews(now: number): Promise<string> {
  const day = dayKey(new Date(now));
  return heardShot(await editSave(SHOTS, readShots, shot(day)), day);
}

const AGAIN = 90 * 1000; // the phone sometimes says the same payment twice
const PAIR = 4 * 60 * 1000; // paying in a shop comes from both sides: Apple Pay and the bank
const NAMELESS = ["Apple Pay", "Kaspi", NAMELESS_CARD];
type From = "pay" | "kaspi" | "bank";
async function save(p: { name: string; amount: number; cur: string; way: Way }, from: From, now: number): Promise<string> {
  const { name, amount, cur, way } = p;
  let said = "Already saved.";
  await editSave(MONEY, readMoney, (m) => {
    said = "Already saved.";
    const fromOther = (q: Payment) => (from === "pay" ? q.via === "kaspi" || q.via === "bank" : !q.via);
    const near = m.list.filter((q) => q.phone && q.amount === amount && q.cur === cur && q.way === way && Math.abs(now - q.at) < PAIR);
    if (near.some((q) => !fromOther(q) && (q.name === name || q.via === "both") && Math.abs(now - q.at) < AGAIN)) return m;
    // The other side already told us, so it's the same one. The better name stays.
    const other = near.find(fromOther);
    if (other) return { ...m, list: m.list.map((q) => (q !== other ? q : { ...q, via: "both" as const, ...(NAMELESS.includes(q.name) && !NAMELESS.includes(name) ? { name, kind: kindFor(name, m.list) } : {}) })) };
    if (m.list.length >= MOST) throw new Sorry("The list is full.");
    const mine: Payment = { id: randomUUID().slice(0, 13), at: now, day: dayKey(new Date(now)), name, amount, cur, way, kind: way === "spent" ? kindFor(name, m.list) : "other", phone: true, ...(from === "pay" ? {} : { via: from }) };
    said = `Saved: ${money(amount, cur)} ${way === "got" ? "from" : way === "sent" ? "to" : "at"} ${name.replace(/\.$/, "")}. Bun says: ${judge(mine)}`;
    return paid(mine)(m);
  });
  return said;
}

// A push message from Kaspi or another bank. Null means that it was a sign-in code, and then nothing about it is kept.
export async function bankNews(from: "kaspi" | "bank", body: Record<string, unknown>, now: number): Promise<{ said: string; note: string } | null> {
  const part = (x: unknown) => (typeof x === "string" ? x.slice(0, 1000) : "");
  const h = (from === "bank" ? readBank : readKaspi)([part(body.title), part(body.text)].filter(Boolean).join("\n"));
  if (h.is === "code") return null;
  if (h.is === "skip") return { said: `Nothing saved. ${h.why}`, note: h.why };
  if (h.is === "unknown") return { said: "I didn’t understand this one, so nothing was saved.", note: `I didn’t understand this one: “${h.shape}”` };
  return { said: await save(h, from, now), note: h.name === NAMELESS_CARD ? "It was a payment, but the shop was missing. Check that title is one of the fields." : "It was a payment." };
}
export async function addPayment(body: Record<string, unknown>, now: number): Promise<string> {
  const said = text(body.amount);
  const amount = toNumber(said);
  if (!amount || amount > 1e9) throw new Sorry("No amount came with it, so nothing was saved. You can add it by hand on the Money page.");
  const name = text(body.shop).slice(0, 60) || "Apple Pay";
  return save({ name, amount, cur: currencyOf(said), way: "spent" }, "pay", now);
}
