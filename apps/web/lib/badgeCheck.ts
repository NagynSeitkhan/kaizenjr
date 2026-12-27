import { prisma } from "@course-dashboard/db";
import { readApps } from "@/lib/apps";
import { BADGES, BADGES_KEY, DID, readBadges, type Badge } from "@/lib/badges";
import { readChat } from "@/lib/chat";
import { readCookies } from "@/lib/cookies";
import { readCalls } from "@/lib/fancall";
import { readGlow } from "@/lib/glow";
import { readBoard } from "@/lib/goals";
import { dayKey, show as clock } from "@/lib/items";
import { readMail } from "@/lib/mail";
import { nightsOf } from "@/lib/nights";
import { tasksOn } from "@/lib/pet";
import { GOLD, readPlay } from "@/lib/play";
import { readRoom } from "@/lib/room";
import { readStickers } from "@/lib/stickers";
import { editSave } from "@/lib/saves";
import { readShow } from "@/lib/talkshow";
import { readTimers } from "@/lib/timers";
import { journey, moveDay, readWalk } from "@/lib/walk";
import { readWords } from "@/lib/words";

export interface Moment {
  today: string;
  hour: number;
  minute: number;
  dayOf: (ms: number) => string;
  full: (day: string) => boolean; // everything on the list of that day is done
  temp: number | null;
  wind: number;
  snowing: boolean;
  revealed: boolean;
  did: string;
}
const HOUR = 36e5;
const words = (text: string) => text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const pastNoon = (ms: number) => (ms + 5 * HOUR - 12 * HOUR) % (24 * HOUR); // in Astana, so midnight isn't in the middle of a night

/* eslint-disable @typescript-eslint/no-explicit-any */
export function earned(saves: Map<string, any>, m: Moment): string[] {
  const got: string[] = [];
  const is = (id: string, yes: unknown) => void (yes && got.push(id));
  const list = (key: string): any[] => (Array.isArray(saves.get(key)?.list) ? saves.get(key).list : []);
  const inARow = (days: Set<string>, n: number) => [...days].some((d) => Array.from({ length: n }, (_, i) => moveDay(d, i)).every((x) => days.has(x)));

  const nights = Object.values(nightsOf(saves.get("sleep")));
  is("bear", nights.some((n) => n.asleep >= 9 * 60));
  is("sunrise", nights.some((n) => { const up = pastNoon(n.to) / HOUR; return up >= 16 && up < 18.5; }));
  const bed = new Map(nights.map((n) => [m.dayOf(n.from - 12 * HOUR), pastNoon(n.from) / HOUR]));
  is("early", inARow(new Set([...bed].filter(([, at]) => at >= 7 && at < 11).map(([d]) => d)), 3));
  is("swiss", [...bed.keys()].some((d) => { const at = [0, 1, 2].map((i) => bed.get(moveDay(d, i))); return at.every((x) => x !== undefined) && Math.max(...(at as number[])) - Math.min(...(at as number[])) <= 0.5; }));
  is("owl", m.hour >= 2 && m.hour < 5);

  const walk = readWalk(saves.get("steps"));
  const steps = Object.entries(walk.days);
  is("legs", steps.some(([, n]) => n >= 10_000));
  is("lost", steps.some(([, n]) => n >= 20_000));
  is("mirror", steps.some(([d, n]) => d < m.today && n >= 1000 && String(n) === [...String(n)].reverse().join("")));
  is("bus", inARow(new Set(steps.filter(([, n]) => n >= walk.goal).map(([d]) => d)), 7));
  is("penguin", (walk.days[m.today] ?? 0) >= 5000 && m.temp !== null && m.temp < -15);
  is("postcards", steps.length > 0 && journey(walk, m.today).reached.filter((s) => s.id !== "astana").length >= 3);

  const log: Record<string, any> = saves.get("habit-pet")?.log ?? {};
  const active = new Set(Object.keys(log).filter((d) => log[d]?.done?.length));
  is("snow", m.snowing && m.full(m.today));
  is("storm", m.wind >= 40);
  is("wish", m.hour % 12 === 11 && m.minute === 11);
  is("404", m.hour % 12 === 4 && m.minute === 4);
  is("newyear", m.today.endsWith("-01-01"));
  is("lunch", m.hour >= 5 && m.hour < 13 && m.full(m.today));
  is("groundhog", inARow(active, 14));
  is("ten", [...active].filter((d) => log[d].total && log[d].done.length >= log[d].total).length >= 10);

  const pet = saves.get("habit-pet");
  is("perfect", (Array.isArray(pet?.scores) ? pet.scores : []).some((s: any) => s?.band === 9 || (s?.total > 0 && s.got === s.total)));
  is("free", typeof pet?.exam === "string" && /^\d{4}-\d\d-\d\d$/.test(pet.exam) && m.today > pet.exam);
  const parts = list("essays").filter((e) => e?.done).flatMap((e) => (Array.isArray(e.parts) ? e.parts : [])).map((p: any) => ({ n: words(String(p?.text ?? "")) }));
  is("dot", parts.some((p) => p.n === 150 || p.n === 250));
  is("novel", parts.some((p) => p.n > 350));
  is("dictionary", readWords(saves.get("words")).list.length >= 10);
  is("glow", readGlow(saves.get("glow")).list.length >= 5);
  const show = readShow(saves.get("talkshow")).done;
  is("guest", show.length >= 3);
  is("caller", readCalls(saves.get("fancall")).calls.length >= 5);
  is("voice", [...list("speaking"), ...show].reduce((a, t) => a + (Number(t?.secs) || 0), 0) >= 30 * 60);

  const play = readPlay(saves.get("play"));
  is("gold", play.plush.some((p) => p.id === GOLD));
  is("zoo", play.plush.length >= 5);
  is("weekend", play.karaoke.days.some((d) => play.plush.some((p) => p.day === d) && Object.values(play.sticks).some((s) => s.day === d)));
  is("decor", readRoom(saves.get("room")).placed.length >= 10);
  is("stickers", readStickers(saves.get("stickers")).list.length >= 10);
  const chat = readChat(saves.get("chat"));
  is("hearts", Object.keys(chat.hearts).length >= 10);
  is("names", Object.values(chat.names).some(Boolean));
  is("mail", readMail(saves.get("mail")).opened.length >= 10);

  const apps = readApps(saves.get("apps")).days;
  const counted = Object.keys(apps).sort();
  // The day needs neighbors: without them the counter may just have been off.
  is("offline", counted.some((d) => d < m.today && !apps[d].instagram && Object.keys(apps[d]).length > 0 && apps[moveDay(d, -1)]?.instagram && apps[moveDay(d, 1)]));
  is("checking", counted.some((d) => (apps[d].instagram?.n ?? 0) >= 40));
  const cookies = readCookies(saves.get("cookie")).list;
  is("oracle", cookies.some((c) => c.true));
  is("crumbs", cookies.length >= 7);
  is("dinner", readTimers(saves.get("timers")).list.some((t) => t.kind === "food"));
  is("goals", readBoard(saves.get("goals")).list.length >= 3);
  is("both", m.revealed);
  if (DID.includes(m.did)) got.push(m.did);
  return got;
}

const KEYS = ["habit-pet", "sleep", "steps", "essays", "speaking", "words", "glow", "talkshow", "fancall", "play", "room", "stickers", "chat", "mail", "apps", "cookie", "timers", "goals"];
// Looks for new badges, saves them and says which ones they are.
export async function findBadges(now: Date, sky: { temp: number | null; wind: number; snowing: boolean }, did: string): Promise<Badge[]> {
  const [rows, looks] = await Promise.all([
    prisma.funSave.findMany({ where: { key: { in: [...KEYS, BADGES_KEY] } }, select: { key: true, value: true } }),
    prisma.setting.findMany({ where: { key: { in: ["look", "lookBefore"] } } }),
  ]);
  const saves = new Map<string, any>(rows.map((r) => [r.key, JSON.parse(r.value)]));
  const today = dayKey(now);
  const pet = saves.get("habit-pet");
  const [hour, minute] = clock(now, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).split(":").map(Number);
  const found = earned(saves, {
    ...sky,
    today,
    hour,
    minute,
    did,
    dayOf: (ms) => dayKey(new Date(ms)),
    full: (day) => {
      const tasks = tasksOn(pet, day);
      const done = new Set(pet?.log?.[day]?.done ?? []);
      return tasks.length > 0 && tasks.every((t) => done.has(t.id));
    },
    revealed: looks.some((s) => s.key === "lookBefore") && !looks.some((s) => s.key === "look" && s.value === "brutal"),
  });
  const have = readBadges(saves.get(BADGES_KEY));
  if (found.every((id) => have.got.some((f) => f.id === id))) return [];
  let fresh: string[] = [];
  await editSave(BADGES_KEY, readBadges, (s) => {
    fresh = found.filter((id) => !s.got.some((f) => f.id === id));
    return fresh.length ? { v: 1 as const, got: [...s.got, ...fresh.map((id) => ({ id, day: today }))] } : s;
  });
  return BADGES.filter((b) => fresh.includes(b.id));
}
