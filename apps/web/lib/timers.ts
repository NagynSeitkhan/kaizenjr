// A timer for anything you're waiting for: "food in 30 min", "friend comes at 7".
// No database in here, the browser uses it too.
export const TIMERS = "timers"; // its row in FunSave
export const MOST = 3; // at the same time
const MINUTE = 60_000;
const LONGEST = 12 * 60; // minutes
const KEEP = 3 * 60 * MINUTE; // a finished one goes away by itself after that

export type Kind = "food" | "laundry" | "friend" | "other";
export interface Timer {
  id: string;
  name: string;
  kind: Kind;
  from: number; // when it started and when it's over
  to: number;
}
export interface TimerSave {
  v: 1;
  list: Timer[];
}
const KINDS: Kind[] = ["food", "laundry", "friend", "other"];
export function readTimers(x: unknown): TimerSave {
  const list = (x as Partial<TimerSave> | null)?.list;
  const seen = new Set<string>();
  return {
    v: 1,
    list: (Array.isArray(list) ? list : [])
      .filter((t) => t && typeof t.id === "string" && typeof t.name === "string" && KINDS.includes(t.kind) && Number.isFinite(t.from) && Number.isFinite(t.to) && t.to > t.from && !seen.has(t.id) && seen.add(t.id))
      .map(({ id, name, kind, from, to }) => ({ id, name: name.slice(0, 40), kind, from, to })),
  };
}
export const current = (s: TimerSave, now: number) => s.list.filter((t) => t.to + KEEP > now).sort((a, b) => a.to - b.to);
export const startTimer = (t: Timer) => (s: TimerSave): TimerSave => ({ v: 1, list: s.list.some((x) => x.id === t.id) ? s.list : [...current(s, t.from), t] });
export const stopTimer = (id: string) => (s: TimerSave): TimerSave => ({ v: 1, list: s.list.filter((t) => t.id !== id) });
export const later = (id: string, now: number) => (s: TimerSave): TimerSave => ({ v: 1, list: s.list.map((t) => (t.id === id ? { ...t, to: Math.max(t.to, now) + 5 * MINUTE } : t)) });

/* ---------- Reading what you typed ---------- */
const kindOf = (name: string): Kind => {
  if (/laundry|\bwash|\bdryer|\bclothes\b|стирк/i.test(name)) return "laundry";
  if (/\b(friends?|guests?|mom|mum|dad|sister|brother|grandma|cousins?)\b|гост|подруг/i.test(name)) return "friend";
  if (/\b(food|pizza|burgers?|sushi|delivery|order|doner|kebab|ramen|noodles|boba|chicken|lunch|dinner|breakfast|snacks?|cake|cookies|rice|soup|pasta|coffee|tea|baursaks?|manty|plov)\b|еда|доставк|заказ/i.test(name)) return "food";
  if (/\b(comes|coming|visits?|arrives)\b/i.test(name)) return "friend";
  return "other";
};
const ASTANA = 5 * 60; // minutes ahead of UTC, all year
const dayMinutes = (now: number) => (Math.floor(now / MINUTE) + ASTANA) % (24 * 60);

// Gives the timer, or what's wrong in words.
export function readTimer(text: string, now: number, id: string): Timer | string {
  const say = text.trim().replace(/\s+/g, " ");
  let minutes: number | null = null;
  let name = say;
  const take = (find: RegExp, count: (m: RegExpExecArray) => number | null) => {
    if (minutes !== null) return;
    const m = find.exec(say);
    if (!m) return;
    minutes = count(m);
    if (minutes !== null) name = `${say.slice(0, m.index)} ${say.slice(m.index + m[0].length)}`;
  };
  const num = (s: string | undefined) => Number((s ?? "0").replace(",", "."));
  // A time on the clock. "7" can be the morning or the evening, so it's the next one.
  const clock = (m: RegExpExecArray) => {
    const [hour, minute, half] = [Number(m[1]), Number(m[2] ?? 0), m[3]?.toLowerCase()];
    if (hour > 23 || minute > 59 || (half && (hour > 12 || !hour))) return null;
    const both = !half && hour > 0 && hour <= 12 && m[1][0] !== "0";
    const hours = half ? [(hour % 12) + (half === "pm" ? 12 : 0)] : both ? [hour % 12, (hour % 12) + 12] : [hour];
    return Math.min(...hours.map((h) => (h * 60 + minute - dayMinutes(now) + 24 * 60) % (24 * 60) || 24 * 60)) - (now % MINUTE) / MINUTE;
  };
  take(/\b(?:in )?half an hour\b/i, () => 30);
  take(/\b(?:in )?an hour and a half\b/i, () => 90);
  take(/\b(?:in )?an hour\b/i, () => 60);
  take(/\b(?:in |for )?(\d+(?:[.,]\d+)?) ?(?:h|hrs?|hours?)\b(?: ?(?:and )?(\d+) ?(?:m|mins?|minutes?)?\b)?/i, (m) => num(m[1]) * 60 + num(m[2]));
  take(/\b(?:in |for )?(\d+(?:[.,]\d+)?) ?(?:m|mins?|minutes?)\b/i, (m) => num(m[1]));
  take(/\b(?:at|by|until|till) (\d{1,2})(?:[:.](\d\d))? ?(am|pm)?\b/i, clock);
  take(/\b(\d{1,2}):(\d\d) ?(am|pm)?\b/i, clock);
  take(/\b(\d{1,2})()? ?(am|pm)\b/i, clock);
  take(/\b(?:in )?(\d+)$/i, (m) => num(m[1]));
  if (minutes === null) return "When? Try something like “food in 30 min” or “friend comes at 7”.";
  if (minutes <= 0) return "That’s now already!";
  if (minutes > LONGEST) return "That’s more than 12 hours. Add it as a task on the front page instead.";
  const clean = name.trim().replace(/\s+/g, " ").replace(/^(of|for) /i, "").replace(/ (for|in|at|of|by)$/i, "").replace(/[\s,.:-]+$/, "").slice(0, 40) || "Timer";
  return { id, name: clean[0].toUpperCase() + clean.slice(1), kind: kindOf(clean), from: now, to: Math.round(now + minutes * MINUTE) };
}

/* ---------- What they say while you wait ---------- */
// Six lines and then the end, so with 30 minutes there's a new one every five.
// "3: Hi" is number 3 talking, and {5} is the name of number 5.
const LINES: Record<Kind, string[][]> = {
  food: [
    [
      "5: FOOD IS COMING. i will wait by the door. calmly",
      "5: was that a scooter?? no. it was the wind",
      "5: i can smell it. nobody else can but i can",
      "3: {5} is lying on the floor now. i put a pillow there",
      "5: tell my carrots i loved them",
      "5: i see a light... is it... the driver...",
      "5: IT'S HERE!!! I LIVE!!! OPEN THE DOOR",
    ],
    [
      "4: distance to the food: far. checking again soon",
      "5: how far is far. in carrots",
      "2: I'm not hungry. I'm just standing next to the door, beautifully.",
      "5: i ate a sticker. it was not food",
      "1: STAY WITH US {5}!!! THINK OF SOUP!!!",
      "0: {5} wrote a will. i get the fridge.",
      "1: FOOD!!!! FOOD FOOD FOOD!!!!",
    ],
  ],
  laundry: [
    [
      "3: okay, everyone's socks are in. I counted them",
      "3: I counted again and one sock is missing",
      "0: it's in the machine. it's always in the machine.",
      "3: what if it's scared in there",
      "5: the machine is walking. hello machine",
      "3: almost done, little sock, be brave",
      "3: the laundry is done! don't leave it wet, sweetie",
    ],
    [
      "2: Careful with my skirt. It has fans.",
      "4: 800 spins per minute. i respect this machine",
      "5: can i go in next",
      "3: NO. and please step away from the door, {5}",
      "1: IT'S SPINNING SO FAST!!! GO GO GO!!!",
      "0: the last ten minutes of laundry are not real minutes.",
      "3: all done! it smells so good. come and get it",
    ],
  ],
  friend: [
    [
      "4: guest detected. i made a cleaning plan with 14 steps",
      "1: I'M PUTTING EVERYTHING UNDER THE BED!!!",
      "0: the bed is full.",
      "3: I made cookies, and some more cookies, and tea",
      "2: Nobody touch my hair. We have ten things to do and I am two of them.",
      "1: THEY'RE ALMOST HERE!!! ACT NORMAL!!!",
      "5: DING DONG. i mean. that was the door",
    ],
    [
      "3: someone's coming? I have nothing ready! only two cakes",
      "5: does the guest bring snacks. important question",
      "4: 9 of 14 steps done. {5} is step 10",
      "2: I'll sit here and look like I always sit here.",
      "0: hide the laundry. no, not in the oven.",
      "1: I SEE SOMEONE!!! no it's a tree",
      "3: they should be here now! hugs for everyone",
    ],
  ],
  other: [
    [
      "4: timer started. i'm watching it so you don't have to",
      "4: everything is going as planned",
      "5: is it time yet",
      "4: it's not time yet, {5}. more than half is gone",
      "0: {4} hasn't blinked in a while.",
      "4: nearly there. i have goosebumps",
      "4: TIME. exactly on time. beautiful",
    ],
    [
      "4: stopwatch ready. go",
      "2: Take your time. I always do.",
      "4: halfway soon. nobody touch the stopwatch",
      "5: i touched it. sorry",
      "4: recalculated. we're fine. {5} is not allowed here anymore",
      "1: ALMOST!!! ALMOST!!! ALMOST!!!",
      "4: DONE. and it was a good one",
    ],
  ],
};
export const STEPS = 6;
const sum = (s: string) => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
export const progress = (t: Timer, now: number) => Math.min(1, Math.max(0, (now - t.from) / (t.to - t.from)));
export function lineAt(t: Timer, now: number): { by: number; text: string } {
  const lines = LINES[t.kind][sum(t.id) % LINES[t.kind].length];
  const line = lines[now >= t.to ? STEPS : Math.min(STEPS - 1, Math.floor(progress(t, now) * STEPS))];
  return { by: Number(line[0]), text: line.slice(3).replaceAll("'", "’") };
}
export function leftText(t: Timer, now: number): string {
  const minutes = Math.ceil((t.to - now) / MINUTE);
  if (minutes <= 0) return "now";
  if (minutes === 1) return "1 min left";
  const h = Math.floor(minutes / 60);
  return `${h ? `${h} h ` : ""}${minutes % 60 || !h ? `${minutes % 60} min ` : ""}left`;
}
