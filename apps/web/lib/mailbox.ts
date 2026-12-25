import { prisma } from "@course-dashboard/db";
import { dayKey } from "@/lib/items";
import { allLetters, MAIL, readMail, type Letter, type MailSave } from "@/lib/mail";
import type { Saved } from "@/lib/useSave";
import { readWords, WORDS_KEY } from "@/lib/words";

const DAY = 24 * 60 * 60 * 1000;
const isDay = (x: unknown): x is string => typeof x === "string" && /^\d{4}-\d\d-\d\d$/.test(x);
const move = (day: string, n: number) => new Date(Date.parse(day) + n * DAY).toISOString().slice(0, 10);

export interface Post {
  found: Letter[];
  first: Saved<MailSave>;
  fullDays: number; // each one is a pick for the pixel room
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function getPost(now = new Date()): Promise<Post> {
  const rows = await prisma.funSave.findMany({ where: { key: { in: ["habit-pet", "essays", "speaking", "sleep", WORDS_KEY, MAIL] } }, select: { key: true, value: true, version: true } });
  const saves = new Map<string, any>(rows.map((r) => [r.key, JSON.parse(r.value)]));
  const today = dayKey(now);
  const { letters, fullDays } = write(saves, today);
  return { found: letters, first: { version: rows.find((r) => r.key === MAIL)?.version ?? 0, value: readMail(saves.get(MAIL)) }, fullDays };
}
export const unopened = (p: Post) => p.found.length - p.found.filter((l) => p.first.value.opened.some((o) => o.id === l.id)).length;
export const gifts = (p: Post) => allLetters(p.found, p.first.value).filter((l) => l.gift && p.first.value.opened.some((o) => o.id === l.id)).map((l) => l.gift);

function write(saves: Map<string, any>, today: string) {
  const pet = saves.get("habit-pet");
  const letters: Letter[] = [{ id: "hello", day: "2026-12-26", job: "", title: "We have a mailbox now!", text: "When something good happens, one of us will write to you about it. Some letters have a gift inside for our room.\n\nSo go do something good. We’re waiting!", gift: "" }];
  const send = (id: string, day: string | undefined, job: string, title: string, text: string, gift = "") => {
    if (isDay(day) && day <= today) letters.push({ id, day, job, title, text, gift });
  };

  // Full days and streaks
  const log = pet?.log ?? {};
  const logged = Object.keys(log).filter((k) => isDay(k) && k <= today && log[k]?.done?.length).sort();
  const full = logged.filter((k) => log[k].total && log[k].done.length >= log[k].total);
  send("full-1", full[0], "", "We’re so full!", "You did everything on your list, the whole thing. This was the first time!\n\nFrom now on every full day also gets us something for our room, so we’re cheering extra loudly.");
  send("full-10", full[9], "", "Ten full days", "Ten times you finished everything. We counted twice, because it sounded like a lot. It is a lot.");
  send("full-25", full[24], "", "Twenty-five!", "Twenty-five full days. Our room is getting crowded and we love it.");
  send("full-50", full[49], "", "Fifty full days", "Fifty. We don’t even have a joke. We’re just really proud of you.");
  let run = 0;
  const reached = new Map<number, string>();
  logged.forEach((k, i) => {
    run = i && move(logged[i - 1], 1) === k ? run + 1 : 1;
    if (!reached.has(run)) reached.set(run, k);
  });
  send("streak-3", reached.get(3), "", "Three days in a row", "Three days, and you came back every time. We noticed.");
  send("streak-7", reached.get(7), "", "A whole week!", "Seven days in a row. That’s a real habit now, not luck.\n\nWe got you something. It’s gold, sort of.", "trophy");
  send("streak-14", reached.get(14), "", "Two weeks in a row", "Fourteen days! Remember when three was a lot?");
  send("streak-30", reached.get(30), "", "Thirty days in a row", "A month, without a gap. We’re telling everyone.");

  // Every time a score beats the ones before it
  const NAMES: Record<string, string> = { reading: "Reading", listening: "Listening", writing: "Writing", speaking: "Speaking" };
  const best = new Map<string, { worth: number; said: string }>();
  const scores: any[] = (pet?.scores ?? []).filter((s: any) => isDay(s?.date) && NAMES[s.skill] && (s.band || s.total));
  scores.map((s, i) => ({ s, i })).sort((a, b) => (a.s.date < b.s.date ? -1 : a.s.date > b.s.date ? 1 : a.i - b.i)).forEach(({ s }) => {
    const worth = s.band ? s.band / 9 : s.got / s.total;
    const said = s.band ? `band ${s.band}` : `${s.got} of ${s.total}`;
    const before = best.get(s.skill);
    if (before && worth > before.worth) {
      send(`best-${s.skill}-${s.id}`, s.date, s.skill, `Your best ${NAMES[s.skill]} yet`, `${said[0].toUpperCase() + said.slice(1)}! Your best before that was ${before.said}, so this is real progress.\n\nTell me what you did differently, and then do it again.`);
    }
    if (!before || worth > before.worth) best.set(s.skill, { worth, said });
  });

  // Essays
  const essays = ((saves.get("essays")?.list ?? []) as any[]).filter((e) => e?.done && isDay(e.day)).sort((a, b) => a.done - b.done);
  send("essay-1", essays[0]?.day, "writing", "I read your essay", "Your first one from the essay desk. I read all of it, twice.\n\nThe first one is the hardest to start. Here’s something for your desk.", "typewriter");
  send("essay-5", essays[4]?.day, "writing", "Five essays", "Five! Open your first one and your last one next to each other. You’ll see it.");
  send("essay-10", essays[9]?.day, "writing", "Ten essays", "Ten essays. My hand hurts just from thinking about it.");

  // Speaking
  const spoken = ((saves.get("speaking")?.list ?? []) as any[]).filter((e) => isDay(e?.day)).sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
  send("part-3", spoken.find((e) => e.part === 3)?.day, "speaking", "You did Part 3!", "Part 3 is the one everybody wants to skip, and you didn’t.\n\nEvery star needs one of these, so it’s yours.", "mic");
  const days = [...new Set(spoken.map((e) => e.day as string))];
  send("all-parts", days.find((d) => [1, 2, 3].every((p) => spoken.some((e) => e.day === d && e.part === p))), "speaking", "All three parts", "Parts 1, 2 and 3 in one day. That’s a whole Speaking test! The real one is just this, with a stranger.");

  // Sleep
  const nights = Object.values((saves.get("sleep")?.nights ?? {}) as Record<string, { to: number; minutes: number }>).filter((n) => n?.to && n.minutes).sort((a, b) => a.to - b.to);
  const long = nights.find((n) => n.minutes >= 8 * 60);
  send("eight-hours", long && dayKey(new Date(long.to)), "sleep", "Eight hours!!", "You slept eight hours. EIGHT. We tiptoed the whole time.");
  const onTime = Object.entries((pet?.bed?.nights ?? {}) as Record<string, { ok?: boolean }>).filter(([k, n]) => isDay(k) && n?.ok).map(([k]) => k).sort();
  send("on-time-1", onTime[0], "sleep", "You came to bed on time", "Nobody had to wait up for you. It was so quiet and nice.\n\nI put something by the bed, so it’s never too dark.", "moon");
  send("on-time-7", onTime[6], "sleep", "Seven nights on time", "Seven! At this point the moon knows your schedule.");

  // Words
  const words = readWords(saves.get(WORDS_KEY)).list.map((m) => m.day).sort();
  send("word-1", words[0], "", "Your first word", "You wrote a sentence with it, so it’s yours now. It comes back tomorrow to see if you remember.");
  send("word-10", words[9], "", "Ten new words", "Ten words, ten sentences of your own. We’re running out of space on the sign, so we got you this.", "dictionary");
  send("word-30", words[29], "", "Thirty words", "Thirty! You talk like a book now. A good one.");

  // The big days
  const exam = pet?.exam;
  if (isDay(exam)) {
    send("exam-eve", move(exam, -1), "", "For tomorrow", "You did the work already, so tonight you only have to sleep.\n\nWhen you walk in tomorrow, we’re all in your pocket. Quietly.");
    send("exam-done", move(exam, 1), "", "It’s over!", "You did it. Whatever the number is, we watched you get ready for it every day.\n\nNow please do something fun. Here’s a start.", "arcade");
  }
  send("new-year", "2027-01-01", "", "Happy New Year!", "Our first year together, and it’s 2027 already. We made a wish for you, but we can’t tell you or it won’t work.");
  return { letters, fullDays: full.length };
}
