// How often you open an app, and for how long. The iPhone says when one opens or closes
// (app/api/phone). Only the app's name and the time are saved, never what's in it.
export const APPS = "apps"; // its row in FunSave
export const NAMES = {
  instagram: "Instagram",
  tiktok: "TikTok",
  telegram: "Telegram",
  youtube: "YouTube",
  whatsapp: "WhatsApp",
  threads: "Threads",
  pinterest: "Pinterest",
  x: "X",
  reddit: "Reddit",
  netflix: "Netflix",
} as const;
export type App = keyof typeof NAMES;
export const isApp = (x: unknown): x is App => typeof x === "string" && Object.hasOwn(NAMES, x);
const PEOPLE: App[] = ["telegram", "whatsapp"]; // talking to people isn't scrolling, so nobody judges it
export const LIMITS = [15, 30, 45, 60, 90, 120];
const SAME = 60 * 1000; // back in the app within a minute is the same visit
const LOST = 3 * 60 * 60 * 1000; // open for longer means that the "close" never came
const KEEP = 36 * 60 * 60 * 1000;

export interface Use {
  n: number;
  secs: number;
}
export interface AppSave {
  v: 1;
  days: Record<string, Partial<Record<App, Use>>>;
  on: Partial<Record<App, number>>; // open since
  shut: Partial<Record<App, number>>; // closed last
  recent: [number, App][]; // the opens since yesterday, for the question about last night
  limits: Partial<Record<App, number>>; // minutes a day, only if you want one
}
const good = (n: unknown, most: number) => (typeof n === "number" && Number.isFinite(n) && n > 0 ? Math.min(most, Math.round(n)) : 0);
const pick = <T>(x: unknown, fit: (v: unknown) => T | null): Partial<Record<App, T>> =>
  Object.fromEntries(Object.entries((x ?? {}) as object).flatMap(([k, v]) => { const y = isApp(k) ? fit(v) : null; return y === null ? [] : [[k, y]]; }));
export function readApps(x: unknown): AppSave {
  const s = (x ?? {}) as Partial<AppSave>;
  return {
    v: 1,
    days: Object.fromEntries(Object.entries(s.days ?? {}).filter(([d]) => /^\d{4}-\d\d-\d\d$/.test(d)).map(([d, a]) => [d, pick(a, (u) => ({ n: good((u as Use)?.n, 9999), secs: good((u as Use)?.secs, 86400) }))])),
    on: pick(s.on, (n) => good(n, 1e14) || null),
    shut: pick(s.shut, (n) => good(n, 1e14) || null),
    recent: (Array.isArray(s.recent) ? s.recent : []).filter((r) => Array.isArray(r) && good(r[0], 1e14) && isApp(r[1])).map((r): [number, App] => [r[0], r[1]]).slice(-200),
    limits: pick(s.limits, (n) => (LIMITS.includes(n as number) ? (n as number) : null)),
  };
}
const add = (s: AppSave, day: string, app: App, n: number, secs: number): AppSave["days"] => {
  const old = s.days[day]?.[app] ?? { n: 0, secs: 0 };
  return { ...s.days, [day]: { ...s.days[day], [app]: { n: old.n + n, secs: old.secs + secs } } };
};
// "dayOf" is dayKey() from lib/items.ts, because a visit belongs to the day it started on.
export const opened = (app: App, now: number, dayOf: (ms: number) => string) => (s: AppSave): AppSave => {
  const since = s.on[app] ?? 0;
  if (now - since < SAME) return s;
  const again = now - (s.shut[app] ?? 0) < SAME;
  return {
    ...s,
    days: again ? s.days : add(s, dayOf(now), app, 1, 0),
    on: { ...s.on, [app]: now },
    recent: [...s.recent.filter(([at]) => now - at < KEEP), [now, app] as [number, App]].slice(-200),
  };
};
export const closed = (app: App, now: number, dayOf: (ms: number) => string) => (s: AppSave): AppSave => {
  const since = s.on[app];
  if (!since) return s;
  const { [app]: _, ...on } = s.on;
  const ms = now - since;
  return { ...s, on, shut: { ...s.shut, [app]: now }, days: ms > 0 && ms <= LOST ? add(s, dayOf(since), app, 0, Math.round(ms / 1000)) : s.days };
};
export const setLimit = (app: App, minutes: number) => (s: AppSave): AppSave => {
  const { [app]: _, ...rest } = s.limits;
  return { ...s, limits: LIMITS.includes(minutes) ? { ...rest, [app]: minutes } : rest };
};

export interface Row extends Use {
  app: App;
}
export const rowsOf = (day: AppSave["days"][string] | undefined): Row[] =>
  (Object.entries(day ?? {}) as [App, Use][]).map(([app, u]) => ({ app, ...u })).sort((a, b) => b.n - a.n || b.secs - a.secs);
export const minutes = (secs: number) => (secs < 60 ? "under a minute" : secs < 3570 ? `${Math.round(secs / 60)} min` : `${Math.floor(Math.round(secs / 60) / 60)} h${Math.round(secs / 60) % 60 ? ` ${Math.round(secs / 60) % 60} min` : ""}`);
export const times = (n: number) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);
export const heardApp = (s: AppSave, app: App, day: string) => {
  const u = s.days[day]?.[app];
  return `${NAMES[app]}: opened ${times(u?.n ?? 0)} today${u?.secs ? `, about ${minutes(u.secs)}` : ""}.`;
};
// Were you on your phone after "going to sleep"?
export function lateOpen(s: AppSave, from: number, to: number): [number, App] | null {
  return s.recent.filter(([at]) => at > from + SAME && at < Math.min(to, from + 4 * 60 * 60 * 1000)).at(-1) ?? null;
}

// What they say about it. {a} is the app and {n} how many times.
const FEW: [number, string][] = [[3, "Only {n} on {a}. I’m proud of you, sweetie."], [5, "{a}, {n}. there was food on it i hope"], [0, "{n} on {a}. fine. that’s human."]];
const SOME: [number, string][] = [[4, "{a} opened {n}. i’m making a chart. you won’t like the chart"], [1, "{a}!!! {N}!!! DID SOMETHING HAPPEN!!! TELL ME!!!"], [2, "{n} on {a}, and nobody posted me. Rude."]];
const MANY: [number, string][] = [[1, "{N} TODAY!!! I’M NOT JUDGING!!! VIOLET IS!!!"], [2, "I am judging. {a}, {n}. Blink, darling."], [0, "{n}. {a} should pay you a salary."], [5, "you opened {a} {n}. i opened the fridge more. we’re the same"], [4, "at {n} my chart needed a second page. thanks, {a}"]];
const OVER: [number, string][] = [[1, "THE {A} TIME IS OVER!!! YOU SAID SO YOURSELF!!!"], [3, "That was your {a} time for today, love. Come sit with us."], [2, "Past your own {a} limit. Bold. Close it."], [0, "limit’s gone. {a} will survive without you."]];
const KIND: [number, string][] = [[3, "{a} {n} today. Say hi to everyone from us!"], [5, "{a}, {n}. did anyone mention carrots"], [4, "{n} on {a}. talking to humans counts as healthy, i checked"]];
export function comment(s: AppSave, day: string): { by: number; text: string } | null {
  const rows = rowsOf(s.days[day]).filter((r) => r.n);
  if (!rows.length) return null;
  const over = rows.find((r) => s.limits[r.app] && r.secs >= s.limits[r.app]! * 60);
  const row = over ?? rows.find((r) => !PEOPLE.includes(r.app)) ?? rows[0];
  const lines = over ? OVER : PEOPLE.includes(row.app) ? KIND : row.n < 5 ? FEW : row.n < 12 ? SOME : MANY;
  const [by, text] = lines[(row.n + Math.round(Date.parse(day) / 864e5)) % lines.length];
  const [a, n] = [NAMES[row.app], times(row.n)];
  const said = text.replace("{a}", a).replace("{A}", a.toUpperCase()).replace("{n}", n).replace("{N}", n.toUpperCase());
  return { by, text: said };
}
