import { prisma, Prisma } from "@course-dashboard/db";
import { sendTelegramPicture } from "@course-dashboard/shared";
import { askMonth, GOALS, unanswered } from "@/lib/goals";
import { DAY, dayKey } from "@/lib/items";
import { crew, jobMap, jobOf, type Job } from "@/lib/jobs";
import { tasksOn } from "@/lib/pet";
import { headRow, Paper, textWidth, type Color } from "@/lib/postcard-draw";
import { hoursText, nightsOf } from "@/lib/nights";

// Every Sunday evening the squad sends a postcard with your week to Telegram.
// Called by the daily timer (app/api/backup/cron), so one that failed is tried
// again on Monday and Tuesday.
const KEY = "lastPostcard"; // the Sunday it was sent for

const at = (day: string) => Date.parse(`${day}T12:00:00Z`);
const move = (day: string, n: number) => new Date(at(day) + n * DAY).toISOString().slice(0, 10);
const weekday = (day: string) => new Date(at(day)).getUTCDay(); // 0 is Sunday
const short = (day: string) => new Date(at(day)).toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric" });

interface Week {
  from: string;
  to: string;
  things: number;
  full: number;
  nights: number;
  minutes: number; // a night, on average
  star: { who: string; count: number; job: Job } | null;
  kind: string; // the pet, when there's no squad
  picture: string | null; // the star's own picture
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function getWeek(sunday: string): Promise<Week> {
  const from = move(sunday, -6);
  const days = Array.from({ length: 7 }, (_, i) => move(from, i));
  // A day wider on both sides, because the days are counted in Astana.
  const range = { gte: new Date(at(from) - 2 * DAY), lt: new Date(at(sunday) + 2 * DAY) };
  const [rows, deadlines, tasks] = await Promise.all([
    prisma.funSave.findMany({ where: { key: { in: ["habit-pet", "pet-art", "sleep"] } }, select: { key: true, value: true } }),
    prisma.deadline.findMany({ where: { deletedAt: null, completedAt: range }, select: { completedAt: true } }),
    prisma.task.findMany({ where: { deletedAt: null, sourceType: { not: "SHEET" }, status: { state: "DONE", updatedAt: range } }, select: { status: { select: { updatedAt: true } } } }),
  ]);
  const saves = new Map<string, any>(rows.map((r) => [r.key, JSON.parse(r.value)]));
  const pet = saves.get("habit-pet");
  const art = saves.get("pet-art");
  const finished = [...deadlines.map((d) => d.completedAt!), ...tasks.map((t) => t.status!.updatedAt)].filter((d) => days.includes(dayKey(d))).length;

  const map = jobMap(pet, art);
  const worked = new Map<string, { count: number; jobs: Map<Job, number> }>();
  let eaten = 0;
  let full = 0;
  for (const day of days) {
    const done: string[] = Array.isArray(pet?.log?.[day]?.done) ? pet.log[day].done : [];
    eaten += done.length;
    if (done.length && done.length >= pet.log[day].total) full++;
    for (const task of tasksOn(pet, day).filter((t) => done.includes(t.id))) {
      const job = jobOf(task);
      const who = job && map[job];
      if (!job || !who) continue;
      const w = worked.get(who) ?? { count: 0, jobs: new Map() };
      w.count++;
      w.jobs.set(job, (w.jobs.get(job) ?? 0) + 1);
      worked.set(who, w);
    }
  }
  const order = crew(pet, art);
  const [best] = [...worked].sort((a, b) => b[1].count - a[1].count || order.indexOf(a[0]) - order.indexOf(b[0]));
  const slept = Object.values(nightsOf(saves.get("sleep"))).filter((n) => days.includes(dayKey(new Date(n.to))));
  const who = best?.[0] ?? order[0] ?? null;
  return {
    from,
    to: sunday,
    things: eaten + finished,
    full,
    nights: slept.length,
    minutes: slept.length ? Math.round(slept.reduce((sum, n) => sum + n.asleep, 0) / slept.length) : 0,
    star: best ? { who: best[0], count: best[1].count, job: [...best[1].jobs].sort((a, b) => b[1] - a[1])[0][0] } : null,
    kind: who ?? pet?.look?.kind ?? "radish",
    picture: (pet?.look?.kind === "custom" && art?.parts?.find((p: any) => String(p?.id) === who)?.src) || null,
  };
}

const HEART = ["0110110", "1111111", "1111111", "0111110", "0011100", "0001000"];
const MOON = ["0011100", "0111000", "1110000", "1110001", "0111111", "0011110"];
const SPARK = ["0001000", "0011100", "1111111", "0011100", "0001000"];
const CROWN = ["1000100010001", "1100101010011", "1111111111111", "1111111111111", "1111111111111"];
const seeded = (a: number) => () => (a = (a * 16807) % 2147483647) / 2147483647;
const many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
const DID: Record<Job, string> = { reading: "Reading", listening: "Listening", writing: "Writing", speaking: "Speaking", mistakes: "Mistakes", sleep: "Sleep" };

export async function drawPostcard(week: Week): Promise<Buffer> {
  const W = 400;
  const H = 266;
  const p = new Paper(W, H);
  p.box(0, 0, W, H, "#ffffff");
  // The view: the dashboard's evening sky, stars and houses.
  const [x0, y0, w, h] = [8, 8, W - 16, H - 16];
  for (const [from, to, c] of [[0, 0.34, "#21125a"], [0.34, 0.58, "#3a1f7d"], [0.58, 0.8, "#57309a"], [0.8, 1, "#7a3fa8"]] as const)
    p.box(x0, y0 + Math.round(h * from), w, Math.round(h * to) - Math.round(h * from), c);
  const r = seeded(Number(week.to.replace(/-/g, "")) % 2147483646);
  for (let i = 0; i < 60; i++) {
    const [x, y] = [x0 + 4 + Math.floor(r() * (w - 10)), y0 + 4 + Math.floor(r() * h * 0.55)];
    if (x > 250 || y < 24) p.box(x, y, 2, 2, "#ffffff"); // none behind the words
  }
  for (const [low, high, wall, light] of [[46, 84, "#3b2384", "#ffd45c"], [22, 48, "#1e1050", "#ff86bd"]] as const)
    for (let x = 0; x < w; ) {
      const wide = Math.min(w - x, 24 + Math.floor(r() * 5) * 4);
      const tall = low + Math.floor(r() * ((high - low) / 4)) * 4;
      p.box(x0 + x, y0 + h - tall, wide, tall, wall);
      for (let a = 5; a < wide - 6; a += 8) for (let b = 6; b < tall - 6; b += 10) if (r() < 0.55) p.box(x0 + x + a, y0 + h - tall + b, 3, 4, light);
      x += wide;
    }

  // The stamp
  p.box(W - 62, 18, 42, 48, "#ffffff");
  for (let i = 0; i < 6; i++) p.box(W - 60 + i * 7, 16, 4, 2, "#ffffff"), p.box(W - 60 + i * 7, 66, 4, 2, "#ffffff");
  for (let i = 0; i < 7; i++) p.box(W - 64, 20 + i * 7, 2, 4, "#ffffff"), p.box(W - 20, 20 + i * 7, 2, 4, "#ffffff");
  p.box(W - 58, 22, 34, 40, "#8fdcff");
  p.bitmap(HEART, W - 55, 32, 4, "#ff4f9e");

  // Whoever did the most stands on the right, on a little stage.
  const mid = 308;
  const floor = 214;
  p.box(mid - 66, floor - 2, 132, 38, "#22124d");
  p.box(mid - 63, floor + 1, 126, 32, "#ff4f9e");
  p.box(mid - 63, floor + 1, 126, 4, "#ffb3d9");
  const top = (week.picture && (await paintPicture(p, week.picture, mid, floor))) || p.sprite(week.kind, mid, floor);
  if (week.star) {
    p.bitmap(CROWN, mid - 14, top - 9, 2, "#22124d");
    p.bitmap(CROWN, mid - 13, top - 8, 2, "#ffd45c");
  }
  const label = week.star ? `${many(week.star.count, "job")} done` : "See you!";
  p.text(label, mid - Math.round(textWidth(label) / 2), floor + 24, "#22124d");

  p.text("Our week", 24, 56, "#22124d", 2), p.text("Our week", 22, 54, "#ffffff", 2);
  p.text(`${short(week.from)} to ${short(week.to)}`, 22, 80, "#ffb3d9");
  const facts: [string, string][] = [
    [String(week.things), week.things === 1 ? "thing done" : "things done"],
    week.nights ? [`${Math.floor(week.minutes / 60)}:${String(week.minutes % 60).padStart(2, "0")}`, "sleep a night"] : ["?", "no sleep tracked"],
    [String(week.full), week.full === 1 ? "full day" : "full days"],
  ];
  facts.forEach(([number, words], i) => {
    const y = 108 + i * 32;
    p.bitmap([HEART, MOON, SPARK][i], 22, y - 14, 2, ["#ff4f9e", "#ffd45c", "#7fe3ff"][i]);
    const next = p.text(number, 44, y, "#ffffff");
    p.text(words, next + 7, y, "#e4dcf8");
  });
  return p.png(3);
}

// Your own picture, made small enough to be pixel art. Also says how high the head is.
async function paintPicture(p: Paper, src: string, mid: number, bottom: number): Promise<number | null> {
  const data = src.match(/^data:image\/[a-z+]+;base64,(.+)$/)?.[1];
  if (!data) return null;
  try {
    const sharp = (await import("sharp")).default;
    const { data: px, info } = await sharp(Buffer.from(data, "base64")).ensureAlpha().trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 1 }).resize({ width: 124, height: 112, fit: "inside" }).raw().toBuffer({ resolveWithObject: true });
    for (let y = 0; y < info.height; y++)
      for (let x = 0; x < info.width; x++) {
        const i = (y * info.width + x) * 4;
        if (px[i + 3] > 128) p.dot(mid - Math.round(info.width / 2) + x, bottom - info.height + y, [px[i], px[i + 1], px[i + 2]].map((v) => Math.min(255, Math.round(v / 24) * 24)) as Color);
      }
    return bottom - info.height + headRow(Array.from({ length: info.height }, (_, y) => Array.from({ length: info.width }, (_, x) => px[(y * info.width + x) * 4 + 3] > 128)));
  } catch (err) {
    console.error("[postcard] couldn't read the picture:", err instanceof Error ? err.message : err);
    return p.sprite("s0", mid, bottom); // someone should be on it
  }
}

export function caption(week: Week, askGoals: boolean): string {
  const said = [
    week.things ? `This week you finished ${many(week.things, "thing")}` : "A quiet week",
    week.nights ? `slept ${hoursText(week.minutes)} a night (${many(week.nights, "night")} tracked)` : "",
    week.full ? `and had ${many(week.full, "full day")}` : "",
  ].filter(Boolean);
  const star = week.star ? ` The one on ${DID[week.star.job]} worked the most.` : "";
  return `${said.join(", ").replace(", and", " and")}.${star} Your week is Wrapped too, on the Fun page. Love, the squad${askGoals ? "\n\nP.S. How are your 2027 goals going? Tell us on the front page." : ""}`;
}

// The week that ends this Sunday.
export const sundayOf = (day: string) => move(day, (7 - weekday(day)) % 7);

export async function sendPostcard({ now = false } = {}): Promise<boolean> {
  const today = dayKey(new Date());
  const last = move(today, -weekday(today)); // today on a Sunday, otherwise the one before
  if (!now && weekday(today) > 2) return false;
  const sunday = now ? sundayOf(today) : last;
  if (!now && !(await claim(sunday))) return false;
  try {
    const week = await getWeek(sunday);
    const goals = await prisma.funSave.findUnique({ where: { key: GOALS }, select: { value: true } });
    const month = askMonth(today);
    await sendTelegramPicture("postcard.png", new Uint8Array(await drawPostcard(week)), caption(week, !!month && unanswered(goals && JSON.parse(goals.value), month).length > 0));
    return true;
  } catch (err) {
    if (!now) await prisma.setting.updateMany({ where: { key: KEY, value: sunday }, data: { value: "" } }); // so tomorrow tries again
    throw err;
  }
}
// The timer may run twice, and only one of them gets to send it.
async function claim(sunday: string): Promise<boolean> {
  if ((await prisma.setting.updateMany({ where: { key: KEY, value: { not: sunday } }, data: { value: sunday } })).count) return true;
  try {
    await prisma.setting.create({ data: { key: KEY, value: sunday } });
    return true;
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") return false;
    throw err;
  }
}
