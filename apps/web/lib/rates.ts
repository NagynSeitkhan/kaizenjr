// What a price from Korea is in tenge, and in burgers. No server code in here.
export const WON = "won"; // its row in FunSave
export const MONEYS = { KRW: ["Won", "₩"], USD: ["Dollars", "$"], EUR: ["Euros", "€"], JPY: ["Yen", "¥"], CNY: ["Yuan", "¥"] } as const;
export type Cur = keyof typeof MONEYS;
export const isCur = (x: unknown): x is Cur => typeof x === "string" && Object.hasOwn(MONEYS, x);
export interface Rates {
  day: string; // as the bank writes it
  from: "bank" | "other"; // the National Bank, or the one we ask when it's silent
  one: Partial<Record<Cur, number>>; // tenge for one
}
// Every money the National Bank knows, and the day it's for.
export function readDay(xml: string): { day: string; one: Record<string, number> } | null {
  const one: Record<string, number> = {};
  for (const [, item] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const get = (tag: string) => new RegExp(`<${tag}>\\s*([^<]*?)\\s*</${tag}>`).exec(item)?.[1] ?? "";
    const cur = get("title");
    const n = Number(get("description")) / Number(get("quant") || 1);
    if (/^[A-Z]{3}$/.test(cur) && Number.isFinite(n) && n > 0) one[cur] = n;
  }
  const day = /<date>\s*(\d\d)\.(\d\d)\.(\d{4})/.exec(xml);
  return one.USD && day ? { day: `${day[3]}-${day[2]}-${day[1]}`, one } : null;
}
export function readBank(xml: string): Rates | null {
  const all = readDay(xml);
  return all?.one.KRW ? { day: all.day, from: "bank", one: Object.fromEntries(Object.entries(all.one).filter(([c]) => isCur(c))) } : null;
}
// The other one says how much of each money a tenge is.
export function readOther(x: unknown): Rates | null {
  const a = x as { base_code?: string; rates?: Record<string, number>; time_last_update_unix?: number } | null;
  if (a?.base_code !== "KZT" || !a.rates || !(a.rates.KRW > 0) || !Number.isFinite(a.time_last_update_unix)) return null;
  const one = Object.fromEntries(Object.entries(a.rates).filter(([c, n]) => isCur(c) && n > 0).map(([c, n]) => [c, 1 / n]));
  return { day: new Date(a.time_last_update_unix! * 1000).toISOString().slice(0, 10), from: "other", one };
}
export interface WonSave {
  v: 1;
  burger: number; // what one costs, in tenge
}
export const BURGER = 3000;
export function readWon(x: unknown): WonSave {
  const n = (x as Partial<WonSave> | null)?.burger;
  return { v: 1, burger: typeof n === "number" && n >= 100 && n <= 100_000 ? Math.round(n) : BURGER };
}
// "12 000", "12,000" and "12k" are all twelve thousand.
export function readPrice(text: string): number | null {
  const t = text.replace(/[\s\u00a0\u202f’'₩$€¥]/g, "").toLowerCase();
  const m = /^(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d{1,2})?)(k|к)?$/.exec(t);
  if (!m) return null;
  const n = (/^\d{1,3}([.,]\d{3})+$/.test(m[1]) ? Number(m[1].replace(/[.,]/g, "")) : Number(m[1].replace(",", "."))) * (m[2] ? 1000 : 1);
  return n > 0 && n <= 1e9 ? n : null;
}
const near = (n: number) => (n < 1 ? "less than one burger" : n < 1.25 ? "one burger" : `${n < 10 ? String(Math.round(n * 2) / 2) : Math.round(n).toLocaleString("en-US").replace(/,/g, " ")} burgers`);
export const inBurgers = (tenge: number, burger: number) => near(tenge / burger);
const LINES: [number, string][] = [[1, "that’s not even a burger. suspicious"], [4, "ok but have you tried eating it"], [12, "so many burgers. i need to sit down"], [40, "that is a burger party. am i invited"], [Infinity, "that’s not a price, that’s a restaurant"]];
export const bunSays = (tenge: number, burger: number) => LINES.find(([most]) => tenge / burger < most)![1];
