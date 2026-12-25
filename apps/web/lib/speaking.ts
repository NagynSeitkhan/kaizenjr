import { prisma } from "@course-dashboard/db";
import "@/public/fun/speaking-cards.js"; // the speaking page uses the same file

interface Questions {
  card: { q: string };
  part1: { topic: string }[];
}
const { SPEAKING } = globalThis as unknown as { SPEAKING: { today(day: string, topic: string): Questions } };

export interface Practice {
  id: string;
  day: string;
  part: 1 | 2 | 3;
  set: string;
  daily: boolean;
  secs: number;
  band: number;
}
export async function getSpeaking(): Promise<Practice[]> {
  const row = await prisma.funSave.findUnique({ where: { key: "speaking" }, select: { value: true } }).catch(() => null);
  const list = row && JSON.parse(row.value).list;
  return Array.isArray(list) ? list : [];
}

// Today's questions, the same ones as on the speaking page, and which parts are done.
export function speakingToday(list: Practice[], day: string, topic: string) {
  const { card, part1 } = SPEAKING.today(day, topic);
  const done = ([1, 2, 3] as const).filter((p) => list.some((e) => e.day === day && e.daily && e.part === p));
  return { question: card.q, subjects: part1.map((p) => p.topic), done };
}
