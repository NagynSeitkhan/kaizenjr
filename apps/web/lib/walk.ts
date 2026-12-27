// Walk to Seoul: your steps move the squad along a real route. Six of them walk, so
// every step of yours counts six times. No database in here, the browser uses it too.
export const STEPS = "steps"; // its row in FunSave
export const WALKERS = 6;
export const STEP = 0.7; // meters
export const MOST = 100_000; // steps in a day
export const GOALS = [4000, 6000, 8000, 10000];

export type Land = "steppe" | "lake" | "mountains" | "desert" | "fields" | "sea" | "city";
export interface Stop {
  id: string;
  name: string;
  at: [number, number]; // north, east
  land: Land; // the way to the next one
  by: number; // who writes the postcard
  text: string;
}
export const ROUTE: Stop[] = [
  { id: "astana", name: "Astana", at: [51.17, 71.45], land: "steppe", by: 2, text: "Day one. My shoes are beautiful and completely wrong for this." },
  { id: "karaganda", name: "Karaganda", at: [49.81, 73.1], land: "steppe", by: 0, text: "everyone kept asking where. in karaganda. that’s where." },
  { id: "balkhash", name: "Balkhash", at: [46.84, 74.98], land: "lake", by: 5, text: "one half of this lake is salty and one half isn’t. i tested both. many times" },
  { id: "almaty", name: "Almaty", at: [43.24, 76.89], land: "mountains", by: 3, text: "The mountains are so close, sweetie! We ate apples and thought of you." },
  { id: "khorgos", name: "Khorgos", at: [44.21, 80.41], land: "mountains", by: 4, text: "border check: 6 passports, 41 snacks to declare. all of them were bun’s" },
  { id: "urumqi", name: "Urumqi", at: [43.83, 87.62], land: "desert", by: 1, text: "THIS CITY IS SO FAR FROM EVERY SEA!!! I SCREAMED AND NO SEAGULL ANSWERED!!!" },
  { id: "dunhuang", name: "Dunhuang", at: [40.14, 94.66], land: "desert", by: 0, text: "a lake in the middle of the sand. quiet. i might stay." },
  { id: "zhangye", name: "Zhangye", at: [38.93, 100.45], land: "mountains", by: 2, text: "The mountains here are striped in every color. Finally, a place that dresses like me." },
  { id: "xian", name: "Xi’an", at: [34.34, 108.94], land: "fields", by: 4, text: "counted the clay soldiers. lost count at 1,204. started again. missed dinner" },
  { id: "beijing", name: "Beijing", at: [39.9, 116.41], land: "fields", by: 1, text: "THE WALL IS SO LONG!!! WE RACED ON IT!!! I WON!!! NOBODY ELSE WAS RACING!!!" },
  { id: "dalian", name: "Dalian", at: [38.91, 121.6], land: "sea", by: 3, text: "We’re taking the ship now. We’ll walk in circles on the deck, so it still counts." },
  { id: "incheon", name: "Incheon", at: [37.46, 126.7], land: "city", by: 5, text: "KOREA. it smells like chicken. i’m never leaving" },
  { id: "seoul", name: "Seoul", at: [37.57, 126.98], land: "city", by: 2, text: "We made it. All of us, on foot, because you kept walking. I cried, but beautifully." },
];
const rad = (d: number) => (d * Math.PI) / 180;
function between([a, b]: [number, number], [c, d]: [number, number]) {
  const h = Math.sin(rad(c - a) / 2) ** 2 + Math.cos(rad(a)) * Math.cos(rad(c)) * Math.sin(rad(d - b) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
// How far each stop is from Astana, in km and in straight lines.
export const FAR = ROUTE.reduce<number[]>((all, s, i) => [...all, i ? all[i - 1] + between(ROUTE[i - 1].at, s.at) : 0], []);
export const WHOLE = FAR.at(-1)!;
export const kmOf = (steps: number) => (steps * STEP) / 1000;

export interface Walk {
  v: 1;
  goal: number;
  days: Record<string, number>;
  seen: string[]; // postcards you've opened
}
const isDay = (d: string) => /^\d{4}-\d\d-\d\d$/.test(d);
export const isSteps = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= MOST;
export function readWalk(x: unknown): Walk {
  const s = (x ?? {}) as Partial<Walk>;
  return {
    v: 1,
    goal: GOALS.includes(s.goal!) ? s.goal! : 6000,
    days: Object.fromEntries(Object.entries(s.days ?? {}).filter(([d, n]) => isDay(d) && isSteps(n)).map(([d, n]) => [d, Math.round(n)])),
    seen: Array.isArray(s.seen) ? ROUTE.map((r) => r.id).filter((id) => s.seen!.includes(id)) : [],
  };
}
// From the phone. It sends today's number many times a day, and that only grows.
export const heardSteps = (day: string, steps: number) => (w: Walk): Walk => ({ ...w, days: { ...w.days, [day]: Math.max(w.days[day] ?? 0, Math.round(steps)) } });
export const wroteSteps = (day: string, steps: number) => (w: Walk): Walk => ({ ...w, days: { ...w.days, [day]: Math.round(steps) } });
export const setGoal = (goal: number) => (w: Walk): Walk => ({ ...w, goal });
export const saw = (id: string) => (w: Walk): Walk => ({ ...w, seen: [...new Set([...w.seen, id])] });

export const moveDay = (day: string, n: number) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
export function journey(w: Walk, today: string) {
  const all = Object.entries(w.days);
  const steps = all.reduce((sum, [, n]) => sum + n, 0);
  const km = kmOf(steps) * WALKERS;
  const at = Math.min(WHOLE, km);
  const last = FAR.findLastIndex((f) => at >= f - 1e-9);
  const next = ROUTE[last + 1] as Stop | undefined;
  const part = next ? (at - FAR[last]) / (FAR[last + 1] - FAR[last]) : 0;
  const [a, b] = [ROUTE[last].at, (next ?? ROUTE[last]).at];
  // Your usual day: the last seven before today that have a number.
  const usual = all.filter(([d, n]) => d < today && n > 0).sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, 7).map(([, n]) => n);
  const pace = usual.length ? usual.reduce((x, y) => x + y, 0) / usual.length : w.goal;
  const days = (left: number) => Math.max(1, Math.ceil(left / (kmOf(pace) * WALKERS)));
  let streak = 0;
  for (let d = (w.days[today] ?? 0) >= w.goal ? today : moveDay(today, -1); (w.days[d] ?? 0) >= w.goal; d = moveDay(d, -1)) streak++;
  return {
    steps, km, at, streak, next,
    last: ROUTE[last],
    today: w.days[today] ?? 0,
    spot: [a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part] as [number, number],
    left: next ? FAR[last + 1] - at : 0,
    daysToNext: next ? days(FAR[last + 1] - at) : 0,
    daysToSeoul: next ? days(WHOLE - at) : 0,
    best: all.reduce<[string, number] | null>((b, [d, n]) => (n > (b?.[1] ?? 0) ? [d, n] : b), null),
    average: usual.length ? Math.round(pace) : null,
    reached: ROUTE.slice(0, last + 1),
  };
}

// What they say about your day. "part" is how much of the goal you have.
const MOODS: { until: number; lines: [number, string][] }[] = [
  { until: 0.02, lines: [[0, "we haven’t moved. i’m growing roots."], [1, "ARE WE THERE YET??? WE DIDN’T EVEN START???"], [5, "i sat down. i live here now"]] },
  { until: 0.3, lines: [[2, "This is a photo stop, not a walk."], [4, "current speed: a tired snail. i made a chart"], [5, "is there a shop on the way. can we walk to the shop"]] },
  { until: 0.7, lines: [[3, "Good, good. A little more fresh air, sweetie?"], [1, "WE’RE MOVING!!! I CAN SEE THINGS GETTING BIGGER!!!"], [0, "not bad. keep going. i’m not tired. you’re tired."]] },
  { until: 1, lines: [[4, "almost at the goal. one walk around the block does it"], [2, "So close. Don’t stop on my good side."], [3, "Just a few more minutes, I packed water for you."]] },
  { until: 1.6, lines: [[1, "GOAL!!! WE DID IT!!! MY LEGS ARE SINGING!!!"], [3, "You did it! Shoes off, feet up, drink something."], [5, "goal reached. i declare soup"]] },
  { until: Infinity, lines: [[0, "ok who are you and why are we running."], [4, "this doesn’t fit in my chart. i’m buying a bigger chart"], [2, "People are staring. As they should."]] },
];
const LAZY: [number, string][] = [
  [0, "it’s evening and we’re still at the same tree. i named it."],
  [4, "steps today: a number so small i won’t say it out loud"],
  [5, "i dug a hole. i’m in the hole now. walk and i come out"],
  [2, "I dressed up for this road and we never left."],
];
export function mood(part: number, hour: number, day: string): { by: number; text: string; lazy: boolean } {
  const lazy = part < 0.3 && hour >= 18;
  const lines = lazy ? LAZY : MOODS.find((m) => part < m.until)!.lines;
  const [by, text] = lines[Math.round(Date.parse(day) / 864e5) % lines.length];
  return { by, text, lazy };
}
