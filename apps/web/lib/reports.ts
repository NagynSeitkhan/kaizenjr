import { dayNumber, type Facts } from "@/lib/chat";

// The group chat in the brutal look: what the same day sounds like when six machines
// tell it. The number is the unit, and unit 05 is still very much a bunny.
export interface Report {
  unit: number;
  text: string;
  alert?: boolean;
}
type Line = [number, string];

const DONE: Record<string, Line[]> = {
  reading: [[0, "Reading: complete."], [4, "Reading: complete. Three passages neutralised."]],
  listening: [[1, "Listening: complete. Volume was adequate."], [0, "Listening: complete. Nothing was missed. Allegedly."]],
  writing: [[2, "Writing: complete. The page did not survive."], [4, "Writing: complete. Words were counted. All of them."]],
  speaking: [[1, "Speaking: complete. Human voice detected."], [2, "Speaking: complete. The walls have been informed."]],
  mistakes: [[4, "Mistakes: reviewed. They will not be missed."], [0, "Mistakes: reviewed. Filed under history."]],
  sleep: [[3, "Shutdown: on time. Unusual."], [3, "Shutdown: on time. This has been noted."]],
};
const WAITING: Record<string, Line[]> = {
  reading: [[0, "Reading: pending. The text is waiting. It has no feelings about this."], [4, "Reading: pending."]],
  listening: [[1, "Listening: pending. Silence is not an answer."], [0, "Listening: pending."]],
  writing: [[2, "Writing: pending. The blank page is winning."], [4, "Writing: pending. Current word count: 0."]],
  speaking: [[1, "Speaking: pending. Microphone is ready. It was born ready."], [2, "Speaking: pending."]],
  mistakes: [[4, "Mistakes: not reviewed. They are multiplying."], [0, "Mistakes: not reviewed."]],
  sleep: [],
};
const EXTRA: Line[] = [
  [5, "Carrot supply: critical."],
  [5, "Carrot supply: recovered. Do not ask how."],
  [5, "Perimeter checked. Found grass. Investigating."],
  [5, "Ears: operational. Both of them."],
  [5, "A door was open. It is now more open."],
  [5, "Requesting snacks. This is the ninth request."],
  [3, "Hydration of the operator: unknown. Drink water."],
  [3, "The operator has a neck. The neck requests a break."],
  [3, "Posture scan: disappointing."],
  [3, "Reminder: blinking is free."],
  [2, "Mood: dark. Lighting: also dark. Excellent."],
  [2, "All mirrors inspected. Results: flawless."],
  [2, "A dramatic pause was scheduled. This was it."],
  [2, "Applause levels: zero. Unacceptable."],
  [1, "Energy: 112%. Cause: unknown. Continuing."],
  [1, "Morale has been increased by force."],
  [1, "Enthusiasm test: passed. The windows did not."],
  [1, "Good news exists. Details to follow."],
  [4, "Everything was counted. Then it was counted again."],
  [4, "Statistics are 100% statistics."],
  [4, "Average outcome: above average."],
  [4, "Chance of rain in this room: 0%."],
  [0, "All units present."],
  [0, "Nothing to report. This is the report."],
  [0, "Efficiency: acceptable."],
  [0, "Order was restored. It had not been lost."],
];

// The same all day, so it reads like a log and not like a slot machine.
const one = <T,>(list: T[], seed: number): T => list[((seed * 2654435761) >>> 0) % list.length];
export function reportsOf(f: Facts): Report[] {
  const n = dayNumber(f.today);
  const list: Report[] = [];
  const say = (line: Line | undefined, alert = false) => line && list.push({ unit: line[0], text: line[1], alert });

  say(f.hour < 6 ? [0, "It is night. The operator is awake. Why."] : f.hour < 12 ? [0, "Morning. All systems on."] : f.hour < 18 ? [0, "Day in progress."] : f.hour < 21 ? [0, "Evening. Closing open tasks."] : [0, "Late. Shutdown recommended."], f.hour < 6);
  if (f.left !== null && f.left > 1) say([4, `Exam in ${f.left} days. The exam does not know what is coming.`], f.left <= 3);
  if (f.left === 1) say([4, "Exam: tomorrow. All preparation is final."], true);
  if (f.left === 0) say([4, "Exam: today. Target acquired."], true);
  f.done.forEach((job, i) => say(one(DONE[job] ?? [], n + i)));
  f.waiting.slice(0, 2).forEach((job, i) => say(one(WAITING[job]?.length ? WAITING[job] : [[0, "One order pending."]], n + i), true));
  if (f.full) say([1, "Daily quota: 100%. Confetti denied."]);
  else if (f.missed) say([2, "Yesterday was incomplete. It has been forgiven. Once."]);
  if (f.streak > 1) say([4, `Continuous operation: ${f.streak} days.`]);
  if (f.score) say(f.score.best ? [4, `${f.score.skill} score received. It is a record.`] : [4, `${f.score.skill} score received and filed.`]);
  if (f.essay) say([2, `Document received: ${f.essay.words} words. No survivors among the commas.`]);
  if (f.word) say([0, `New word acquired: “${f.word}”.`]);
  if (f.plush) say([5, "One soft object was extracted from a machine. Purpose: classified."]);
  say(one(EXTRA, n * 3 + 1));
  say(one(EXTRA.filter((x) => !list.some((r) => r.text === x[1])), n * 7 + (f.hour >= 15 ? 2 : 5)));
  if (!list.some((r) => r.unit === 5)) say(one(EXTRA.filter((x) => x[0] === 5), n));
  return list;
}
