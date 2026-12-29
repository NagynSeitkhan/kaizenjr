// Who owes me: you paid, and your friends pay you back. In tenge. Names of friends are
// private, so like Money this isn't in the backup that goes to Telegram.
import { money } from "@/lib/amounts";

export const OWES = "owes"; // its row in FunSave
export const FRIENDS = 12; // on one bill
const MOST = 1000;

export interface Share {
  name: string;
  sum: number;
  back?: string; // the day they paid
}
export interface Bill {
  id: string;
  day: string;
  what: string;
  total: number;
  who: Share[];
}
export interface Owes {
  v: 1;
  bills: Bill[]; // oldest first
}
const isDay = (d: unknown): d is string => typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d);
const isSum = (n: unknown): n is number => Number.isInteger(n) && (n as number) > 0 && (n as number) <= 1e9;
export const tidy = (text: string, most = 30) => text.replace(/\s+/g, " ").trim().slice(0, most);
export const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
export function readOwes(x: unknown): Owes {
  const s = (x && typeof x === "object" ? x : {}) as Partial<Owes>;
  const once = new Set<string>();
  return {
    v: 1,
    bills: (Array.isArray(s.bills) ? s.bills : [])
      .filter((b) => b && typeof b.id === "string" && isDay(b.day) && isSum(b.total) && Array.isArray(b.who) && !once.has(b.id) && once.add(b.id))
      .map((b) => ({
        id: b.id,
        day: b.day,
        what: tidy(String(b.what ?? ""), 60) || "Something",
        total: b.total,
        who: b.who.filter((w) => w && typeof w.name === "string" && tidy(w.name) && isSum(w.sum)).map((w): Share => ({ name: tidy(w.name), sum: w.sum, ...(isDay(w.back) ? { back: w.back } : {}) })),
      }))
      .filter((b) => b.who.length)
      .sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.id < b.id ? -1 : 1))
      .slice(-MOST),
  };
}

/* ---------- A new bill ---------- */
// "Aida, Dana and Ali" are three people. Written twice is still one.
export function readNames(text: string): string[] {
  const names = text.split(/[,;\n+&]|\s(?:and|и|және)\s/i).map((n) => tidy(n)).filter(Boolean);
  return names.filter((n, i) => names.findIndex((m) => same(m, n)) === i).slice(0, FRIENDS);
}
// Everybody pays the same. What can't be shared is yours, because you're nice.
export const equal = (total: number, friends: number, me: boolean) => (friends ? Math.floor(total / (friends + (me ? 1 : 0))) : 0);
export const newBill = (b: Omit<Bill, "id">, now = Date.now()): Bill => ({ ...b, id: `b${now.toString(36)}${Math.floor(Math.random() * 1296).toString(36)}` });
export const addBill = (b: Bill) => (s: Owes): Owes => (s.bills.some((x) => x.id === b.id) ? s : readOwes({ ...s, bills: [...s.bills, b] }));
export const dropBill = (id: string) => (s: Owes): Owes => ({ ...s, bills: s.bills.filter((b) => b.id !== id) });
const mark = (hit: (b: Bill, w: Share) => boolean, back: string | undefined) => (s: Owes): Owes => ({
  ...s,
  bills: s.bills.map((b) => (b.who.some((w) => hit(b, w)) ? { ...b, who: b.who.map((w) => (hit(b, w) ? { name: w.name, sum: w.sum, ...(back ? { back } : {}) } : w)) } : b)),
});
// These bills of one friend, so what's added on another device meanwhile isn't paid by accident.
export const paidBack = (name: string, ids: string[], day: string) => mark((b, w) => ids.includes(b.id) && same(w.name, name) && !w.back, day);
export const notPaid = (name: string, ids: string[]) => mark((b, w) => ids.includes(b.id) && same(w.name, name), undefined);

/* ---------- Who and how much ---------- */
const days = (a: string, b: string) => Math.max(0, Math.round((Date.parse(b) - Date.parse(a)) / 864e5));
export interface Debtor {
  name: string;
  sum: number;
  since: string; // the oldest one
  days: number;
  bills: { id: string; day: string; what: string; sum: number }[];
}
export function debtors(s: Owes, today: string): Debtor[] {
  const all = new Map<string, Debtor>();
  for (const b of s.bills)
    for (const w of b.who) {
      if (w.back) continue;
      const d = all.get(w.name.toLowerCase()) ?? { name: w.name, sum: 0, since: b.day, days: days(b.day, today), bills: [] };
      d.name = w.name;
      d.sum += w.sum;
      d.bills.push({ id: b.id, day: b.day, what: b.what, sum: w.sum });
      all.set(w.name.toLowerCase(), d);
    }
  return [...all.values()].sort((a, b) => (a.since < b.since ? -1 : a.since > b.since ? 1 : b.sum - a.sum));
}
export const owedAll = (list: Debtor[]) => list.reduce((n, d) => n + d.sum, 0);
// The friends you share with most come first.
export function friends(s: Owes): string[] {
  const n = new Map<string, { name: string; n: number }>();
  for (const b of s.bills) for (const w of b.who) n.set(w.name.toLowerCase(), { name: w.name, n: (n.get(w.name.toLowerCase())?.n ?? 0) + 1 });
  return [...n.values()].sort((a, b) => b.n - a.n || (a.name < b.name ? -1 : 1)).map((x) => x.name);
}
export interface Done {
  name: string;
  sum: number;
  what: string;
  back: string;
  took: number;
  id: string;
}
export const history = (s: Owes): Done[] => s.bills.flatMap((b) => b.who.flatMap((w) => (w.back ? [{ id: b.id, name: w.name, sum: w.sum, what: b.what, back: w.back, took: days(b.day, w.back) }] : []))).sort((a, b) => (a.back < b.back ? 1 : a.back > b.back ? -1 : a.id < b.id ? 1 : -1));

/* ---------- The debt collector ---------- */
export type Tone = 0 | 1 | 2; // the first week, the first month, after that
export const toneOf = (d: Pick<Debtor, "days">): Tone => (d.days < 7 ? 0 : d.days < 30 ? 1 : 2);
const LINES: Record<Tone, string[]> = {
  0: ["{name} has {sum} of ours. i’m calm. look how calm i am", "{name}, {sum}. i ironed the suit just in case", "we wait politely for {sum} from {name}. for now"],
  1: ["{name}. {sum}. {days} days. i bought a briefcase", "i practiced my serious face for {name}. {days} days, {sum}", "i’m not angry at {name}. i’m a professional. {sum}, please"],
  2: ["{days} days. {name} has forgotten {sum}. the suit has not", "{sum} from {name}. the interest is one carrot a day, so {days} carrots", "i sat in front of {name}’s door in my mind. for {days} days. {sum}"],
};
const pick = <T,>(list: T[], key: string) => list[[...key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % list.length];
const fill = (text: string, d: Debtor) => text.replace("{name}", d.name).replace("{sum}", money(d.sum)).replace("{days}", String(d.days));
export const collector = (d: Debtor) => fill(pick(LINES[toneOf(d)], d.since + d.name), d);
export const FREE = ["nobody owes us anything. i’m wearing the suit anyway", "no debts. i’m going to invoice someone for a carrot", "all clear. the briefcase is full of snacks now"];
export const free = (day: string) => pick(FREE, day);

// A message for a friend. You send it yourself, and it's friendly at any age of the debt.
export function reminder(d: Debtor): string {
  const what = d.bills.length === 1 ? ` for “${d.bills[0].what}”` : ` for ${d.bills.length} things (${d.bills.slice(0, 4).map((b) => b.what).join(", ")}${d.bills.length > 4 ? " and more" : ""})`;
  return [
    `Hi ${d.name}! Tiny reminder: ${money(d.sum)}${what}. No rush, my bunny just likes order.`,
    `Hi ${d.name}! My bunny put on a suit because of ${money(d.sum)}${what}. Can you send it when you have a minute?`,
    `Hi ${d.name}! It’s been ${d.days} days, and my bunny now has a suit and a briefcase. It’s ${money(d.sum)}${what}. Please save me from the bunny.`,
  ][toneOf(d)];
}
