import type { Slide } from "@/components/Story";
import { minutes } from "@/lib/apps";
import type { Job } from "@/lib/jobs";
import { inWords } from "@/lib/mood";
import { hoursText } from "@/lib/nights";
import type { Stretch } from "@/lib/wrapped";

// The words of a week, a month and the road to IELTS. The browser makes the slides, so this has
// no database in it.
const num = (n: number) => Math.round(n).toLocaleString("en-US");
const many = (n: number, one: string) => `${num(n)} ${one}${n === 1 ? "" : "s"}`;
const date = (day: string, how: Intl.DateTimeFormatOptions) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", ...how });
const weekday = (day: string) => date(day, { weekday: "long" });
const short = (day: string) => date(day, { month: "short", day: "numeric" });
const long = (day: string) => date(day, { month: "long", day: "numeric" });
export const isMonth = (s: Pick<Stretch, "id">) => s.id.length === 7;
export const nameOf = (s: Pick<Stretch, "id" | "from" | "to">) => (isMonth(s) ? date(s.from, { month: "long", year: "numeric" }) : `${short(s.from)} to ${short(s.to)}`);

// The numbers here are for a week, so a month needs more.
export function titleOf(w: Stretch): [title: string, why: string, who: number] {
  const k = Math.max(1, w.days / 7);
  if (w.full >= 5 * k) return ["The Main Dancer", `${w.full} full days. The center position is yours.`, 2];
  if (w.steps && w.steps.days >= 3 && w.steps.sum / w.steps.days >= 8000) return ["The Tour Bus", "You walked so much that the squad asked for new shoes.", 4];
  if (w.sleep && w.sleep.nights >= 3 && ((!isMonth(w) && w.sleep.late.past >= 14) || w.sleep.average < 360)) return ["The Night Shift", `Again. The moon says hi. Earlier this ${isMonth(w) ? "month" : "week"}, please?`, 0];
  if (w.apps && w.apps.n >= 150 * k) return ["The Head of Scrolling", `${w.apps.top} sends flowers.`, 2];
  if (w.sleep && w.sleep.nights >= 3 && w.sleep.average >= 450) return ["The Sleeping Beauty", "Rested, glowing, unstoppable.", 3];
  if (w.words + w.essays >= 5 * k || w.spoken >= 30 * k) return ["The Scriptwriter", "So many words, and all of them yours.", 4];
  if (w.steps && w.steps.sum >= 25000 * k) return ["The Leading Walker", "One foot, then the other. That’s the whole secret.", 5];
  return ["The Main Character", "Everyone else was in the background, politely.", 1];
}

const real = (slides: (Slide | false | null | undefined | 0)[]) => slides.filter((x): x is Slide => !!x);
const diff = (now: number, before: number, say: (n: number) => string, more: string, less: string, what: string) => (Math.round(now) === Math.round(before) ? ` The same as the ${what} before.` : ` That’s ${say(Math.abs(now - before))} ${now > before ? more : less} than the ${what} before.`);
const studied = (w: Stretch) => [w.words && many(w.words, "new word"), w.kazakh && many(w.kazakh, "Kazakh word"), w.spoken && `${num(w.spoken)} min of speaking`, w.essays && many(w.essays, "essay")].filter((x): x is string => !!x);
const and = (list: string[]) => (list.length < 2 ? list.join("") : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`);

// A week or a month, next to the one before it.
export function slidesOf(w: Stretch, before: Stretch | undefined, squares: Slide[1], moods: Slide[1]): Slide[] {
  const month = isMonth(w);
  const what = month ? "month" : "week";
  const day = month ? long : weekday;
  const s = w.sleep;
  const b = before?.sleep;
  // Two months are only fair next to each other when the dashboard was there for all of both.
  const fair = before && (!month || (before.since === before.from && w.since === w.from)) ? before : undefined;
  const [title, why, who] = titleOf(w);
  const study = studied(w);
  const all = month ? w.days : 7;
  const colored = w.moods.filter(Boolean);
  const hard = colored.filter((m) => m === 1 || m === 2).length > colored.length / 2;
  return real([
    [`Your ${what}, Wrapped`, nameOf(w), month && w.since > w.from ? `From ${long(w.since)}, that’s when we moved in. Before that, no witnesses.` : "Six of us watched. We have notes.", 1],
    w.things > 0 && ["You finished", many(w.things, "thing"), `${w.full ? `${many(w.full, "day")} with everything done.` : "Every one of them counts."}${fair?.things ? diff(w.things, fair.things, num, "more", "less", what) : ""}`, 3],
    month && w.things > 0 && ["Your month in squares", squares, "One square a day. The darker, the more you did.", 4],
    w.best && w.things > w.best.count && ["Your best day", day(w.best.day), `${many(w.best.count, "thing")} in one day. Who even are you?`, 2],
    month && w.streak > 2 && ["Your longest streak", many(w.streak, "day"), "In a row! I SCREAMED EVERY SINGLE DAY!!!", 1],
    s && ["You slept about", `${hoursText(s.average)}${s.nights > 1 ? " a night" : ""}`, `From ${many(s.nights, "night")}.${b && b.nights > 1 && s.nights > 1 ? diff(s.average, b.average, hoursText, "more", "less", what) : ""}`, 0],
    s && s.nights > 1 && ["Your longest sleep", hoursText(s.long.minutes), `The night before ${day(s.long.day)}. Nobody dared to wake you up.`, 5],
    s && ["The latest you went to bed", s.late.at, `On ${month ? `the night of ${long(s.late.day)}` : `${weekday(s.late.day)} night`}. ${s.late.past >= 13 ? "The squad was asleep. The squad noticed anyway." : "Honestly? Not bad at all."}`, 0],
    w.steps && ["You walked", `${w.steps.km.toFixed(1)} km`, `${num(w.steps.sum)} steps${w.steps.days < all ? ` in ${many(w.steps.days, "day")}` : ""}, so the squad got ${num(w.steps.squad)} km closer to Seoul.${fair?.steps?.days === 7 && w.steps.days === 7 && !month ? diff(w.steps.sum, fair.steps.sum, num, "more", "less", what) : ""}`, 4],
    w.steps && w.steps.days > 1 && ["Your walking day", day(w.steps.top.day), `${num(w.steps.top.n)} steps. MY LEGS ARE STILL SINGING!!!`, 1],
    colored.length > 1 && [`Your ${what} in colors`, moods, `${inWords(w.moods)} ${hard ? `A hard ${what}. You got through all of it, and that counts.` : "Every color belongs in there."}`, 3],
    study.length > 0 && ["You practiced", study[0], study.length > 1 ? `And ${and(study.slice(1))}. The brain is getting big.` : "The brain is getting big.", 4],
    w.apps && ["You opened your apps", w.apps.n === 1 ? "once" : `${num(w.apps.n)} times`, `Mostly ${w.apps.top}, ${num(w.apps.topN)} of them.${w.apps.secs >= 60 ? ` About ${minutes(w.apps.secs)} in there.` : ""}${w.apps.days < all ? ` Counted on ${many(w.apps.days, "day")}.` : ""}${!month && fair?.apps?.days === 7 && w.apps.days === 7 ? diff(w.apps.n, fair.apps.n, num, "more", "less", what) : ""}`, 2],
    month && w.good && [w.good.n === 1 ? "One good thing in your jar" : `${num(w.good.n)} good things in your jar`, `“${w.good.one}”`, "This one happened to you. I just wanted to say it again.", 3],
    [`So this ${what} you were`, title, why, who],
  ]);
}

const JOBS: Record<Job, string> = { reading: "Reading", listening: "Listening", writing: "Writing", speaking: "Speaking", mistakes: "Mistake review", sleep: "Going to bed on time" };
// From the first day of the plan to the exam. Nothing in here says how the exam went.
export function examSlides(w: Stretch, squares: Slide[1], worker: (job: Job) => number): Slide[] {
  const [job, times] = w.jobs.find(([j]) => j !== "sleep") ?? [];
  return real([
    ["Your road to IELTS, Wrapped", many(w.days, "day"), `From ${long(w.from)} to ${long(w.to)}. Sit down, breathe, it’s over.`, 3],
    w.things > 0 && ["You finished", many(w.things, "thing"), w.full ? `${many(w.full, "day")} with everything done.` : "Every one of them counts.", 1],
    w.things > 0 && ["All of it in squares", squares, "One square a day. The darker, the more you did. The light ones were for breathing.", 4],
    w.streak > 1 && ["Your longest streak", many(w.streak, "day"), "Without a break. Respect.", 0],
    job && times && ["You did this the most", JOBS[job], `${times === 1 ? "Once" : `${num(times)} times`}. I carried this whole team, by the way.`, worker(job)],
    w.essays > 0 && ["You wrote", many(w.wrote, "word"), `In ${many(w.essays, "essay")}. That’s about ${many(Math.max(1, Math.round(w.wrote / 275)), "page")} of a book. Our book.`, 2],
    w.spoken > 0 && ["You talked out loud for", `${num(w.spoken)} min`, "To a bunny. In English. And you didn’t stop.", 5],
    w.words > 0 && ["You learned", many(w.words, "new word"), "They’re yours now, exam or no exam.", 3],
    w.climb && ["Your biggest climb", w.climb.skill, `From ${w.climb.from} to ${w.climb.to}. I have it in the spreadsheet, in green.`, 4],
    w.sleep && ["You slept about", `${hoursText(w.sleep.average)}${w.sleep.nights > 1 ? " a night" : ""}`, "The most underrated study method.", 0],
    w.steps && ["And you walked", `${w.steps.km.toFixed(1)} km`, "Fresh air counts as preparation. We checked.", 4],
    ["Whatever the paper says", "You showed up", "The number comes later. This part is already yours, and we were there for all of it.", 2],
  ]);
}
