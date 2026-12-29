// Money: what the iPhone says after Apple Pay, and what you write yourself. No
// database in here, the browser uses it too.
import { HOME } from "@/lib/amounts";

export const MONEY = "money"; // its row in FunSave
export const MOST = 8000;
export const KINDS = {
  food: "Food", groceries: "Groceries", coffee: "Coffee and boba", ride: "Rides", shopping: "Shopping", fun: "Fun", beauty: "Beauty", health: "Health", home: "Home and phone", study: "Study", other: "Other",
} as const;
export type Kind = keyof typeof KINDS;
export type Way = "spent" | "sent" | "got";
const VIAS = ["kaspi", "bank", "both"] as const;
export type Via = (typeof VIAS)[number];
export const FROM: Record<Via, string> = { kaspi: "Kaspi", bank: "Bank", both: "Apple Pay" };
export interface Payment {
  id: string;
  at: number;
  day: string;
  name: string;
  amount: number;
  cur: string;
  one?: number; // tenge for one of that money on that day, from the National Bank
  way: Way;
  kind: Kind;
  phone?: true; // the iPhone told us
  via?: Via; // from a message of Kaspi or another bank, or from that and Apple Pay. Without it only Apple Pay
}
export interface Money {
  v: 1;
  hide: boolean; // cover the amounts
  list: Payment[]; // oldest first
}
export function readMoney(x: unknown): Money {
  const s = (x ?? {}) as Partial<Money>;
  const seen = new Set<string>();
  return {
    v: 1,
    hide: s.hide === true,
    list: (Array.isArray(s.list) ? s.list : [])
      .filter((p) => p && typeof p.id === "string" && !seen.has(p.id) && Number.isFinite(p.at) && /^\d{4}-\d\d-\d\d$/.test(p.day) && typeof p.name === "string" && Number.isFinite(p.amount) && p.amount > 0 && seen.add(p.id))
      .map((p): Payment => ({ id: p.id, at: p.at, day: p.day, name: p.name.slice(0, 60), amount: p.amount, cur: typeof p.cur === "string" ? p.cur : HOME, ...(p.cur !== HOME && Number.isFinite(p.one) && p.one! > 0 ? { one: p.one } : {}), way: p.way === "sent" || p.way === "got" ? p.way : "spent", kind: p.kind in KINDS ? p.kind : "other", ...(p.phone ? { phone: true as const } : {}), ...(p.phone && VIAS.includes(p.via!) ? { via: p.via } : {}) }))
      .sort((a, b) => a.at - b.at),
  };
}
// What it was in tenge. Null for foreign money without a rate yet.
export const tenge = (p: Payment): number | null => (p.cur === HOME ? p.amount : p.one ? Math.round(p.amount * p.one) : null);
// Days whose rate is still missing, newest first.
export const daysToAsk = (m: Money) => [...new Set(m.list.filter((p) => tenge(p) === null).map((p) => p.day))].sort().reverse();
export const addRates = (days: Record<string, Record<string, number>>) => (m: Money): Money => ({ ...m, list: m.list.map((p) => (tenge(p) === null && days[p.day]?.[p.cur] > 0 ? { ...p, one: days[p.day][p.cur] } : p)) });
const GUESSES: [Kind, RegExp][] = [
  ["coffee", /coffee|cof+e|starbucks|boba|bubble|\btea\b|кофе|чай|\bcafe\b|latte|matcha/i],
  ["groceries", /magnum|galmart|\bsmall\b|ramstore|metro cash|supermarket|market|grocer|магнум|супермаркет|продукт|азық/i],
  ["ride", /taxi|yandex[ .]?go|yandex[ .]?taxi|indrive|uber|\bbolt\b|\bbus\b|такси|avtobus|автобус|cts|petrol|fuel|qazaq ?oil|helios|sinooil|air ?astana|fly ?arystan|temir ?zhol|train|flight/i],
  ["beauty", /beauty|salon|nail|gold ?apple|золот\p{L}* яблок|\bhair|cosmetic|barber|brow|lash/iu],
  ["health", /pharm|apteka|аптека|clinic|dent|doctor|hospital|gym|fitness|invictus/i],
  ["study", /book|ielts|british council|course|udemy|coursera|stationery|marwin|meloman|print/i],
  ["fun", /cinema|kino|chaplin|ticket|concert|netflix|spotify|youtube|steam|playstation|nintendo|game|karaoke|weverse|album|photocard/i],
  ["shopping", /zara|h&m|uniqlo|bershka|pull ?& ?bear|stradivarius|nike|adidas|wildberries|ozon|aliexpress|temu|pinduoduo|taobao|poizon|amazon|shein|technodom|sulpak|mechta|lc waikiki|clothes|shoes|dress/i],
  ["home", /beeline|kcell|tele2|altel|activ|internet|rent|electric|ikea|jysk|leroy|laundry|icloud|apple\.com|itunes/i],
  ["food", /burger|kfc|mcdonald|\bi.?m\b|pizza|dodo|papa john|sushi|doner|döner|донер|wolt|glovo|yandex[ .]?eat|chocofood|restaurant|ресторан|bakery|kitchen|food|lunch|dinner|breakfast|ramen|noodle|chicken|snack|steak|grill|kimbap|gimbap|korean|tteok|bbq|бургер|пицца|суши|столовая|тамақ/i],
];
// The kind you chose for the same shop before wins. “Other” isn't much of a choice, so it guesses again.
export function kindFor(name: string, list: Payment[]): Kind {
  const key = name.trim().toLowerCase();
  const old = list.findLast((p) => p.way === "spent" && p.kind !== "other" && p.name.toLowerCase() === key);
  return old?.kind ?? GUESSES.find(([, is]) => is.test(name))?.[0] ?? "other";
}
export const paid = (p: Payment) => (m: Money): Money => (m.list.some((q) => q.id === p.id) ? m : { ...m, list: [...m.list, p].sort((a, b) => a.at - b.at) });
export const dropPayment = (id: string) => (m: Money): Money => ({ ...m, list: m.list.filter((p) => p.id !== id) });
export const setKind = (id: string, kind: Kind) => (m: Money): Money => ({ ...m, list: m.list.map((p) => (p.id === id ? { ...p, kind } : p)) });
export const hideAmounts = (hide: boolean) => (m: Money): Money => ({ ...m, hide });

const WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const most = <T,>(list: T[], key: (x: T) => string, worth: (x: T) => number) => {
  const sums = new Map<string, { key: string; sum: number; count: number }>();
  for (const x of list) {
    const s = sums.get(key(x)) ?? { key: key(x), sum: 0, count: 0 };
    s.sum += worth(x);
    s.count++;
    sums.set(key(x), s);
  }
  return [...sums.values()].sort((a, b) => b.sum - a.sum || b.count - a.count);
};
// One month in numbers, in tenge. Foreign money without a rate is listed on its own.
export function monthOf(m: Money, month: string) {
  const list = m.list.filter((p) => p.day.startsWith(month));
  const home = list.filter((p) => tenge(p) !== null);
  const worth = (p: Payment) => tenge(p) ?? 0;
  const spent = home.filter((p) => p.way === "spent");
  const sum = (l: Payment[]) => l.reduce((s, p) => s + worth(p), 0);
  const shops = most(spent, (p) => p.name.toLowerCase(), worth);
  const often = [...shops].sort((a, b) => b.count - a.count || b.sum - a.sum)[0];
  return {
    list, spent: sum(spent), count: spent.length,
    sent: sum(home.filter((p) => p.way === "sent")),
    got: sum(home.filter((p) => p.way === "got")),
    kinds: most(spent, (p) => p.kind, worth) as { key: Kind; sum: number; count: number }[],
    often: often && { name: spent.findLast((p) => p.name.toLowerCase() === often.key)!.name, count: often.count },
    biggest: spent.reduce<Payment | null>((b, p) => (!b || worth(p) > worth(b) ? p : b), null),
    weekday: most(spent, (p) => WEEK[new Date(`${p.day}T12:00:00Z`).getUTCDay()], worth)[0] ?? null,
    food: spent.filter((p) => p.kind === "food" || p.kind === "coffee").length,
    turned: list.some((p) => p.cur !== HOME && tenge(p) !== null),
    abroad: most(list.filter((p) => tenge(p) === null && p.way === "spent"), (p) => p.cur, (p) => p.amount),
  };
}
export const monthName = (month: string) => new Date(`${month}-15T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "long" });

// Bun judges. Never about how much, only about what.
const BUN: Record<Kind, string[]> = {
  food: ["excellent. where is my half", "i smelled it from here. approved", "no carrots in it. i checked. minus one point", "this is why i believe in people"],
  groceries: ["did you buy carrots. show me the bag", "a full fridge. i’m so proud", "groceries are just snacks with a plan"],
  coffee: ["drinkable snack. approved", "did it have boba. it should have boba", "you’ll be awake until thursday"],
  ride: ["we could have hopped there. but ok", "did the driver have snacks", "vroom. approved"],
  shopping: ["is it edible? no? strange choice", "does it have a pocket for carrots", "pretty. can’t eat it. but pretty"],
  fun: ["fun is food for the brain. i read that on a snack", "did you get popcorn", "approved. i want to come next time"],
  beauty: ["you look like a very fancy carrot. compliment", "smells nice. tastes bad. don’t ask", "glowing. approved"],
  health: ["healthy like a carrot. good", "take care of my human please", "vitamins are candy that studied"],
  home: ["boring but we need a home for the snacks", "the wifi stays. so do i", "adult stuff. i’m a bunny. i looked away"],
  study: ["brain food. not real food. but ok", "will this be in the exam", "smart. suspicious, but smart"],
  other: ["mysterious. i’m writing it down", "what is it and can i eat it", "no comment. chewing"],
};
export const judge = (p: Payment) => {
  const lines = p.way === "sent" ? ["you sent it away? was it at least for snacks", "kind human. approved"] : p.way === "got" ? ["money came IN? soup for everyone", "we’re rich. i’m ordering"] : BUN[p.kind];
  return lines[[...p.id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7) % lines.length];
};
export const TITLES: Record<Kind, string> = {
  food: "Main character of every restaurant", groceries: "Guardian of the full fridge", coffee: "Powered by drinks", ride: "Always on the way somewhere", shopping: "Walking new collection", fun: "Certified fun person", beauty: "Glow in human form", health: "Healthy like a carrot", home: "Real adult, allegedly", study: "Future genius", other: "International person of mystery",
};
