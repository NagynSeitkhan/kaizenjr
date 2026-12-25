// Who does what in the squad. The same rules as "Jobs" in public/fun/habit-pet.html,
// for when the server has to know. Keep the two in step.
export const JOBS = ["reading", "listening", "writing", "speaking", "mistakes", "sleep"] as const;
export type Job = (typeof JOBS)[number];

const JOB_OF: Record<string, Job | null> = {
  read: "reading", check: "reading", listen: "listening", write: "writing", speak: "speaking", list: "mistakes", fix: "mistakes", sleep: "sleep",
  send: null, rest: null, pack: null, route: null, id: null, words: null,
};
const JOB_WORDS: [Job, RegExp][] = [["mistakes", /mistake/i], ["speaking", /speak/i], ["listening", /listen/i], ["writing", /writ|essay/i], ["reading", /\bread/i], ["sleep", /\bsleep|\bbed/i]];
export const jobOf = (h: { id: string; name: string }): Job | null =>
  Object.hasOwn(JOB_OF, h.id) ? JOB_OF[h.id] : (JOB_WORDS.find(([, words]) => words.test(h.name))?.[0] ?? null);

/* eslint-disable @typescript-eslint/no-explicit-any */
export function crew(pet: any, art: any): string[] {
  const lead = Number(pet?.look?.lead) || 0;
  if (pet?.look?.kind === "squad") return Array.from({ length: 5 }, (_, i) => `s${(lead + i) % 5}`);
  if (pet?.look?.kind === "custom") return (Array.isArray(art?.parts) ? art.parts : []).filter((p: any) => p && !p.off).map((p: any) => String(p.id));
  return [];
}
// Your own choices first, then whoever is still free.
export function jobMap(pet: any, art: any): Partial<Record<Job, string>> {
  const all = crew(pet, art);
  const mine = pet?.jobs?.[pet?.look?.kind] ?? {};
  const out: Partial<Record<Job, string>> = {};
  if (!all.length) return out;
  for (const j of JOBS) if (all.includes(mine[j])) out[j] = mine[j];
  const free = all.filter((w) => !Object.values(out).includes(w));
  let extra = 0;
  for (const j of JOBS) out[j] ??= free.shift() ?? all[all.length - 1 - (extra++ % all.length)];
  return out;
}
