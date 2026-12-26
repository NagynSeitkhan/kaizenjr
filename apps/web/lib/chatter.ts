import { prisma } from "@course-dashboard/db";
import { CHAT, pickMission, readChat, type ChatSave, type Facts, type Mission } from "@/lib/chat";
import { dayKey, show } from "@/lib/items";
import { jobOf, type Job } from "@/lib/jobs";
import { PLAY, readPlay } from "@/lib/play";
import { tasksOn } from "@/lib/pet";
import { itemOf } from "@/lib/room";
import type { Saved } from "@/lib/useSave";
import { nextWord, readWords, WORDS_KEY } from "@/lib/words";

// What the squad can talk about, counted from the saves. The missions of the bias
// aren't stored either: the day decides which one it is.
const DAY = 24 * 60 * 60 * 1000;
const FIRST = "2026-12-26"; // the first day with a mission
const isDay = (x: unknown): x is string => typeof x === "string" && /^\d{4}-\d\d-\d\d$/.test(x);
const move = (day: string, n: number) => new Date(Date.parse(day) + n * DAY).toISOString().slice(0, 10);
const SKILLS: Record<string, string> = { reading: "Reading", listening: "Listening", writing: "Writing", speaking: "Speaking" };

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface Chatter {
  facts: Facts;
  first: Saved<ChatSave>;
  missions: number; // done so far
}
export async function getChatter(now = new Date()): Promise<Chatter> {
  const rows = await prisma.funSave.findMany({ where: { key: { in: ["habit-pet", "essays", "sleep", WORDS_KEY, CHAT, PLAY] } }, select: { key: true, value: true, version: true } });
  const saves = new Map<string, any>(rows.map((r) => [r.key, JSON.parse(r.value)]));
  const pet = saves.get("habit-pet");
  const words = readWords(saves.get(WORDS_KEY));
  const today = dayKey(now);
  const yesterday = move(today, -1);
  const log = pet?.log ?? {};

  const on = (day: string) => {
    const tasks = tasksOn(pet, day);
    const ticked = new Set<string>(Array.isArray(log[day]?.done) ? log[day].done : []);
    const jobs = [...new Set(tasks.map(jobOf).filter((j): j is Job => !!j))];
    const done = jobs.filter((j) => tasks.some((t) => jobOf(t) === j && ticked.has(t.id)));
    const full = tasks.length > 0 && tasks.every((t) => ticked.has(t.id));
    return { jobs, done, full, started: ticked.size > 0, total: tasks.length };
  };
  const exam = isDay(pet?.exam) ? pet.exam : null;
  const wrote = (day: string) => words.list.some((m) => m.day === day);
  const mission = (day: string): Mission | null => {
    if (!pet || day === exam) return null;
    const { jobs, done } = on(day);
    const what = pickMission(day, jobs);
    // Every word is learned already, so there's no word of the day.
    if (what === "word" && !wrote(day) && !nextWord(words)) return null;
    return { what, done: what === "word" ? wrote(day) : done.includes(what) };
  };

  const t = on(today);
  const y = on(yesterday);
  let streak = 0;
  for (let k = log[today]?.done?.length ? today : yesterday; log[k]?.done?.length; k = move(k, -1)) streak++;

  // The newest score, if it's from today or yesterday.
  const scores = ((pet?.scores ?? []) as any[]).filter((s) => isDay(s?.date) && s.date <= today && SKILLS[s.skill] && (s.band || s.total));
  const latest = scores.reduce<any>((a, b) => (!a || b.date >= a.date ? b : a), null);
  const worth = (s: any) => (s.band ? s.band / 9 : s.got / s.total);
  const before = latest ? scores.filter((s) => s !== latest && s.skill === latest.skill) : [];
  const essay = ((saves.get("essays")?.list ?? []) as any[]).filter((e) => e?.done && isDay(e.day) && e.day >= yesterday).sort((a, b) => b.done - a.done)[0];
  const night = Object.values((saves.get("sleep")?.nights ?? {}) as Record<string, { to: number; minutes: number }>).find((n) => n?.to && n.minutes && dayKey(new Date(n.to)) === today);

  const play = readPlay(saves.get(PLAY));
  const caught = play.plush.filter((p) => p.day === today).at(-1);
  const sticks = Object.values(play.sticks).filter((s) => s.day === today).sort((a, b) => b.score - a.score)[0];

  let missions = 0;
  for (let k = FIRST; k <= today; k = move(k, 1)) if (mission(k)?.done) missions++;

  return {
    missions,
    first: { version: rows.find((r) => r.key === CHAT)?.version ?? 0, value: readChat(saves.get(CHAT)) },
    facts: {
      today,
      hour: Number(show(now, { hour: "numeric", hourCycle: "h23" })),
      left: exam ? Math.round((Date.parse(exam) - Date.parse(today)) / DAY) : null,
      mock: /mock/i.test(String(pet?.plan?.[today]?.title ?? "")),
      slept: night?.minutes ?? null,
      done: t.done,
      waiting: t.jobs.filter((j) => !t.done.includes(j) && j !== "sleep"),
      full: t.full,
      missed: !!pet && isDay(pet.start) && yesterday >= pet.start && yesterday >= FIRST && y.total > 0 && !y.full,
      streak,
      score:
        latest && latest.date >= yesterday
          ? { id: String(latest.id), skill: SKILLS[latest.skill], text: latest.band ? `band ${latest.band}` : `${latest.got} of ${latest.total}`, best: before.length > 0 && before.every((s) => worth(s) < worth(latest)) }
          : null,
      essay: essay ? { id: String(essay.id), words: (essay.parts ?? []).reduce((n: number, p: any) => n + (String(p?.text ?? "").match(/\S*[\p{L}\p{N}]\S*/gu)?.length ?? 0), 0) } : null,
      word: words.list.find((m) => m.day === today)?.id ?? "",
      mission: mission(today),
      plush: caught ? { id: caught.id, name: itemOf(caught.id)!.name, gold: caught.id === "plush-gold" } : null,
      records: [
        ...(play.karaoke.day === today ? [{ id: `karaoke-${today}`, game: "karaoke" as const, score: play.karaoke.best }] : []),
        ...(sticks ? [{ id: `lightsticks-${today}`, game: "lightsticks" as const, score: sticks.score }] : []),
      ],
    },
  };
}
