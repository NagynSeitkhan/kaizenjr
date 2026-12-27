import type { Slide } from "@/components/Story";
import { minutes } from "@/lib/apps";
import { hoursText } from "@/lib/nights";
import type { Week } from "@/lib/wrapped";

// The words of a week. The browser makes the slides, so this has no database in it.
const num = (n: number) => Math.round(n).toLocaleString("en-US");
const many = (n: number, one: string) => `${num(n)} ${one}${n === 1 ? "" : "s"}`;
const date = (day: string, how: Intl.DateTimeFormatOptions) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", ...how });
const name = (day: string) => date(day, { weekday: "long" });
const short = (day: string) => date(day, { month: "short", day: "numeric" });
export const weekName = (w: Week) => `${short(w.from)} to ${short(w.sunday)}`;

export function titleOf(w: Week): [title: string, why: string, who: number] {
  if (w.full >= 5) return ["The Main Dancer", `${w.full} full days. The center position is yours.`, 2];
  if (w.steps && w.steps.days >= 3 && w.steps.sum / w.steps.days >= 8000) return ["The Tour Bus", "You walked so much that the squad asked for new shoes.", 4];
  if (w.sleep && w.sleep.nights >= 3 && (w.sleep.late.past >= 14 || w.sleep.average < 360)) return ["The Night Shift", "Again. The moon says hi. Earlier this week, please?", 0];
  if (w.apps && w.apps.n >= 150) return ["The Head of Scrolling", `${w.apps.top} sends flowers.`, 2];
  if (w.sleep && w.sleep.nights >= 3 && w.sleep.average >= 450) return ["The Sleeping Beauty", "Rested, glowing, unstoppable.", 3];
  if (w.words + w.essays >= 5 || w.spoken >= 30) return ["The Scriptwriter", "So many words, and all of them yours.", 4];
  if (w.steps && w.steps.sum >= 25000) return ["The Leading Walker", "One foot, then the other. That’s the whole secret.", 5];
  return ["The Main Character", "Everyone else was in the background, politely.", 1];
}

const diff = (now: number, before: number, say: (n: number) => string, more: string, less: string) => (Math.round(now) === Math.round(before) ? " The same as the week before." : ` That’s ${say(Math.abs(now - before))} ${now > before ? more : less} than the week before.`);
export function slidesOf(w: Week, before: Week | undefined): Slide[] {
  const s = w.sleep;
  const b = before?.sleep;
  const [title, why, who] = titleOf(w);
  const study = [w.words && many(w.words, "new word"), w.spoken && `${num(w.spoken)} min of speaking`, w.essays && many(w.essays, "essay")].filter((x): x is string => !!x);
  const slides: (Slide | false | null | undefined)[] = [
    ["Your week, Wrapped", weekName(w), "Six of us watched. We have notes.", 1],
    w.things > 0 && ["You finished", many(w.things, "thing"), `${w.full ? `${many(w.full, "day")} with everything done.` : "Every one of them counts."}${before?.things ? diff(w.things, before.things, num, "more", "less") : ""}`, 3],
    w.best && w.things > w.best.count && ["Your best day", name(w.best.day), `${many(w.best.count, "thing")} in one day. Who even are you?`, 2],
    s && ["You slept about", `${hoursText(s.average)}${s.nights > 1 ? " a night" : ""}`, `From ${many(s.nights, "night")}.${b && b.nights > 1 && s.nights > 1 ? diff(s.average, b.average, hoursText, "more", "less") : ""}`, 0],
    s && s.nights > 1 && ["Your longest sleep", hoursText(s.long.minutes), `The night before ${name(s.long.day)}. Nobody dared to wake you up.`, 5],
    s && ["The latest you went to bed", s.late.at, `On ${name(s.late.day)} night. ${s.late.past >= 13 ? "The squad was asleep. The squad noticed anyway." : "Honestly? Not bad at all."}`, 0],
    w.steps && ["You walked", `${w.steps.km.toFixed(1)} km`, `${num(w.steps.sum)} steps${w.steps.days < 7 ? ` in ${many(w.steps.days, "day")}` : ""}, so the squad got ${num(w.steps.squad)} km closer to Seoul.${before?.steps?.days === 7 && w.steps.days === 7 ? diff(w.steps.sum, before.steps.sum, num, "more", "less") : ""}`, 4],
    w.steps && w.steps.days > 1 && ["Your walking day", name(w.steps.top.day), `${num(w.steps.top.n)} steps. MY LEGS ARE STILL SINGING!!!`, 1],
    study.length > 0 && ["You practiced", study[0], study.length > 1 ? `And ${study.slice(1).join(" and ")}. The brain is getting big.` : "The brain is getting big.", 4],
    w.apps && ["You opened your apps", w.apps.n === 1 ? "once" : `${num(w.apps.n)} times`, `Mostly ${w.apps.top}, ${num(w.apps.topN)} of them.${w.apps.secs >= 60 ? ` About ${minutes(w.apps.secs)} in there.` : ""}${w.apps.days < 7 ? ` Counted on ${many(w.apps.days, "day")}.` : ""}${before?.apps?.days === 7 && w.apps.days === 7 ? diff(w.apps.n, before.apps.n, num, "more", "less") : ""}`, 2],
    ["So this week you were", title, why, who],
  ];
  return slides.filter((x): x is Slide => !!x);
}
