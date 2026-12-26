import { prisma } from "@course-dashboard/db";
import { dayKey } from "@/lib/items";
import { insideIn, readRoom, ROOM, type Inside } from "@/lib/room";
import { hoursText } from "@/lib/sleep";

// Every month is an album: a photo, a title and a line that you add
// (app/api/albums), and a tracklist counted from what you did that month.
export interface Album {
  month: string; // "2026-12"
  title: string;
  line: string;
  pic: string;
  tracks: { name: string; about: string }[];
  room: Inside | null; // the pixel room as it was
}
export const ALBUM = "album-";

const words = (text: string) => text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const many = (n: number, one: string, more = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : more}`;
const dateName = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric" });
const nextDay = (day: string) => new Date(Date.parse(day) + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
function nextMonth(month: string) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 7); // m is already the next one, they start at 0
}
const isDay = (k: string) => /^\d{4}-\d\d-\d\d$/.test(k);

interface Day {
  things: number; // everything ticked
  studied: boolean; // at least one habit, which is what a streak needs
  full: boolean;
}

export async function getAlbums(): Promise<Album[]> {
  const [rows, deadlines, tasks] = await Promise.all([
    prisma.funSave.findMany({ where: { OR: [{ key: { in: ["habit-pet", "essays", "sleep", ROOM] } }, { key: { startsWith: ALBUM } }] }, select: { key: true, value: true } }),
    prisma.deadline.findMany({ where: { deletedAt: null, completedAt: { not: null } }, select: { completedAt: true } }),
    // The Google sheet sync touches its tasks every time, so their dates don't say when they were done.
    prisma.task.findMany({ where: { deletedAt: null, sourceType: { not: "SHEET" }, status: { state: "DONE" } }, select: { status: { select: { updatedAt: true } } } }),
  ]);
  const saves = new Map(rows.map((r) => [r.key, JSON.parse(r.value)]));
  const pet = saves.get("habit-pet");
  const today = dayKey(new Date());

  const days = new Map<string, Day>();
  const on = (day: string) => {
    if (!days.has(day)) days.set(day, { things: 0, studied: false, full: false });
    return days.get(day)!;
  };
  for (const [day, log] of Object.entries<{ done?: unknown[]; total?: number }>(pet?.log ?? {})) {
    const done = Array.isArray(log?.done) ? log.done.length : 0;
    if (!isDay(day) || day > today || !done) continue;
    Object.assign(on(day), { things: done, studied: true, full: !!log.total && done >= log.total });
  }
  const ticked = [...deadlines.map((d) => d.completedAt), ...tasks.map((t) => t.status?.updatedAt)].filter((d): d is Date => !!d).map(dayKey);
  for (const day of ticked) on(day).things++;

  type Written = { day: string; done: number; parts: { text: string }[] };
  const essays = ((saves.get("essays")?.list ?? []) as Written[]).filter((e) => e?.done && isDay(e.day));
  const nights = Object.entries<{ ok?: boolean }>(pet?.bed?.nights ?? {}).filter(([day, n]) => isDay(day) && n?.ok).map(([day]) => day);

  const sleep = Object.entries<{ minutes: number }>(saves.get("sleep")?.nights ?? {});

  const room = readRoom(saves.get(ROOM));

  const last = today.slice(0, 7);
  const known = [...days.keys(), ...essays.map((e) => e.day), ...[...saves.keys()].filter((k) => k.startsWith(ALBUM)).map((k) => k.slice(ALBUM.length))].map((k) => k.slice(0, 7));
  const albums: Album[] = [];
  for (let month = known.filter((m) => m <= last).sort()[0] ?? last; month <= last; month = nextMonth(month)) {
    const own = saves.get(ALBUM + month) ?? {};
    albums.push({ month, title: own.title ?? "", line: own.line ?? "", pic: own.pic ?? "", tracks: tracksOf(month), room: insideIn(room, month) });
  }
  return albums;

  function tracksOf(month: string) {
    const mine = [...days].filter(([day]) => day.startsWith(month)).sort(([a], [b]) => (a < b ? -1 : 1));
    const best = mine.reduce<[string, Day] | null>((top, d) => (!top || d[1].things > top[1].things ? d : top), null);
    let streak = 0;
    let run = 0;
    let before = "";
    for (const [day, d] of mine) {
      if (!d.studied) continue;
      run = before && nextDay(before) === day ? run + 1 : 1;
      streak = Math.max(streak, run);
      before = day;
    }
    const full = mine.filter(([, d]) => d.full).length;
    const written = essays.filter((e) => e.day.startsWith(month));
    const slept = nights.filter((n) => n.startsWith(month)).length;
    const hours = sleep.filter(([day]) => day.startsWith(month)).map(([, n]) => n.minutes);
    const finished = ticked.filter((d) => d.startsWith(month)).length;
    const total = written.reduce((sum, e) => sum + e.parts.reduce((n, p) => n + words(String(p?.text ?? "")), 0), 0);
    return [
      best && { name: "Best day", about: `${dateName(best[0])}, ${many(best[1].things, "thing")} done` },
      streak > 0 && { name: "Longest streak", about: many(streak, "day") },
      full > 0 && { name: "Full days", about: many(full, "day") },
      written.length > 0 && { name: "Essays", about: `${many(written.length, "essay")}, ${many(total, "word")}` },
      slept > 0 && { name: "In bed on time", about: many(slept, "night") },
      hours.length > 0 && { name: "Sleep", about: `${hoursText(Math.round(hours.reduce((a, b) => a + b, 0) / hours.length))} a night` },
      finished > 0 && { name: "Tasks and deadlines", about: `${many(finished, "thing")} finished` },
    ].filter((t): t is Album["tracks"][number] => !!t);
  }
}
