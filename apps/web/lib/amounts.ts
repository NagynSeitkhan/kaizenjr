// Numbers the way people and iPhones write them: "2 500,00 ₸", "KZT 2,500.00", "5,432", "10k".
const ONE = /\d{1,3}(?:[\s.,’']\d{3})+(?:[.,]\d{1,2})?(?!\d)|\d+(?:[.,]\d+)?/g;
export function toNumber(text: string): number | null {
  const found = text.match(ONE)?.at(-1);
  if (!found) return null;
  const plain = found.replace(/[\s’']/g, "");
  // "2,500" and "2.500" are thousands. A last part of another length is a fraction.
  const n = Number(/^\d{1,3}([.,]\d{3})+$/.test(plain) ? plain.replace(/[.,]/g, "") : plain.replace(/[.,](?=.*[.,])/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : null;
}
const CURRENCIES: [string, RegExp][] = [
  ["USD", /\$|usd/i], ["EUR", /€|eur/i], ["GBP", /£|gbp/i], ["KRW", /₩|krw/i], ["RUB", /₽|rub/i], ["TRY", /₺|\btry\b/i], ["CNY", /¥|cny|rmb/i], ["AED", /aed/i], ["UZS", /uzs/i], ["KGS", /kgs/i],
];
export const HOME = "KZT";
export const currencyOf = (text: string) => CURRENCIES.find(([, is]) => is.test(text))?.[0] ?? HOME;
export const money = (n: number, cur = HOME) => {
  const text = n.toLocaleString("en-US", { maximumFractionDigits: 2 }).replace(/,/g, " ");
  return cur === HOME ? `${text} ₸` : `${text} ${cur}`;
};
// "burger 3 500" is a burger for 3500.
export function readLine(text: string): { name: string; amount: number; cur: string } | null {
  const clean = text.replace(/[\s\u00a0\u202f]+/g, " ").trim();
  const found = [...clean.matchAll(ONE)].at(-1);
  if (!found) return null;
  const at = found.index;
  const rest = clean.slice(at + found[0].length);
  const k = /^ ?[kк](?![\p{L}])/iu.exec(rest);
  const amount = (toNumber(found[0]) ?? 0) * (k ? 1000 : 1);
  if (!(amount > 0) || amount > 1e9) return null;
  const words = `${clean.slice(0, at)} ${k ? rest.slice(k[0].length) : rest}`;
  const name = words.replace(/[₸$€£₩₽₺¥]|(?<![\p{L}])(kzt|usd|eur|gbp|krw|rub|cny|aed|тг|тенге|tenge|tg)(?![\p{L}])/giu, " ").replace(/\s+/g, " ").replace(/^[\s,:.+-]+|[\s,:.+-]+$/g, "").slice(0, 60);
  return { name: name && name[0].toUpperCase() + name.slice(1), amount: Math.round(amount * 100) / 100, cur: currencyOf(words) };
}
