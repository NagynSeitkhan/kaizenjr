import type { Job } from "@/lib/jobs";
import { SCENES, type Scene } from "@/lib/chat-scenes";

// The squad's group chat. What they talk about comes from what really happened
// (lib/chatter.ts), and what they say is in lib/chat-scenes.ts. Once you've seen a
// talk it's saved whole, so it stays the same later. No database in here, the
// browser uses it too.
export const CHAT = "chat"; // its row in FunSave
export const NAMES = ["Luna", "Sunny", "Violet", "Coco", "Mango", "Bun"];
export const COLORS = ["#4d6fe8", "#ffd45c", "#9a6fe0", "#ff4f9e", "#ff9a3d", "#8fd3ff"];
export const YOU = -1;
export const FACES = ["💜", "😂", "😭", "👀", "🔥"];
const MOST = 80; // talks we keep
export const LONGEST_NAME = 16;
export const LONGEST_STATUS = 40;

export interface Line {
  by: number; // who, in the order of your picture, or YOU
  text: string; // {2} is the name of number 2
}
export interface Answer {
  say: string;
  then: Line[];
}
export interface Talk {
  id: string;
  day: string;
  lines: Line[];
  ask?: Answer[]; // gone once you've answered
}
export interface Status {
  text: string;
  day: string;
}
export interface ChatSave {
  v: 1;
  names: Record<string, string>; // your own names for them
  log: Talk[];
  hearts: Record<string, string>; // "talk:line": what you reacted with
  status: Status | null;
}

// What happened lately, from the server.
export interface Mission {
  what: Job | "word";
  done: boolean;
}
export interface Facts {
  today: string;
  hour: number;
  left: number | null; // days until the exam
  mock: boolean;
  slept: number | null; // minutes
  done: Job[]; // today
  waiting: Job[]; // on the list today, but not done
  full: boolean;
  missed: boolean; // yesterday wasn't a full day
  streak: number;
  score: { id: string; skill: string; text: string; best: boolean } | null;
  essay: { id: string; words: number } | null;
  word: string;
  mission: Mission | null;
  plush: { id: string; name: string; gold: boolean } | null; // caught today
  records: { id: string; game: "karaoke" | "lightsticks"; score: number }[]; // best scores from today
}

const isDay = (x: unknown): x is string => typeof x === "string" && /^\d{4}-\d\d-\d\d$/.test(x);
const str = (x: unknown, most: number) => (typeof x === "string" ? x.slice(0, most) : "");
/* eslint-disable @typescript-eslint/no-explicit-any */
const readLines = (x: unknown): Line[] =>
  (Array.isArray(x) ? x : []).filter((l: any) => l && Number.isInteger(l.by) && typeof l.text === "string").map((l: any) => ({ by: l.by, text: str(l.text, 400) }));
export function readChat(x: unknown): ChatSave {
  const s = (x ?? {}) as Partial<ChatSave>;
  const words = (o: unknown, most: number) =>
    Object.fromEntries(Object.entries(o && typeof o === "object" ? o : {}).filter(([, v]) => typeof v === "string" && v).map(([k, v]) => [k, str(v, most)]));
  const seen = new Set<string>();
  return {
    v: 1,
    names: words(s.names, LONGEST_NAME),
    log: (Array.isArray(s.log) ? s.log : [])
      .filter((t) => t && typeof t.id === "string" && isDay(t.day) && !seen.has(t.id) && seen.add(t.id))
      .map((t) => ({
        id: t.id,
        day: t.day,
        lines: readLines(t.lines),
        ...(Array.isArray(t.ask) && t.ask.length && { ask: t.ask.map((a) => ({ say: str(a?.say, 80), then: readLines(a?.then) })) }),
      })),
    hearts: words(s.hearts, 8),
    status: s.status && isDay(s.status.day) && s.status.text ? { text: str(s.status.text, LONGEST_STATUS), day: s.status.day } : null,
  };
}

/* ---------- Changes, for useSave ---------- */
export const heard = (talk: Talk) => (s: ChatSave): ChatSave => {
  if (s.log.some((t) => t.id === talk.id)) return s;
  const log = [...s.log, talk].slice(-MOST);
  const kept = new Set(log.map((t) => t.id));
  return { ...s, log, hearts: Object.fromEntries(Object.entries(s.hearts).filter(([k]) => kept.has(k.slice(0, k.lastIndexOf(":"))))) };
};
export const reply = (id: string, n: number) => (s: ChatSave): ChatSave => ({
  ...s,
  log: s.log.map((t) => {
    const answer = t.id === id ? t.ask?.[n] : undefined;
    return answer ? { id: t.id, day: t.day, lines: [...t.lines, { by: YOU, text: answer.say }, ...answer.then] } : t;
  }),
});
export const react = (key: string, face: string) => (s: ChatSave): ChatSave => {
  const { [key]: old, ...hearts } = s.hearts;
  return { ...s, hearts: old === face ? hearts : { ...hearts, [key]: face } };
};
export const rename = (n: number, name: string) => (s: ChatSave): ChatSave => {
  const { [n]: _, ...names } = s.names;
  const text = name.trim().slice(0, LONGEST_NAME);
  return { ...s, names: text && text !== NAMES[n] ? { ...names, [n]: text } : names };
};
export const nameOf = (s: Pick<ChatSave, "names">, n: number) => s.names[n] ?? NAMES[n % NAMES.length];
export const withNames = (text: string, name: (n: number) => string) => text.replace(/\{(\d)\}/g, (_, n) => name(Number(n)));

/* ---------- Who says what ---------- */
export const dayNumber = (day: string) => Math.round(Date.parse(day) / (24 * 60 * 60 * 1000));
const sum = (s: string) => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);

// "3: Hello" is number 3 talking, and "? Hi > 3: Yay | 5: Yay" is something you can
// answer and what they say to that.
const toLine = (text: string): Line => ({ by: Number(text[0]), text: text.slice(3) });
export function talk(id: string, day: string, scene: Scene, fill: Record<string, string> = {}): Talk {
  const put = (text: string) => text.replace(/\[(\w+)\]/g, (all, key) => fill[key] ?? all);
  const lines = scene.filter((l) => l[0] !== "?").map((l) => toLine(put(l)));
  const ask = scene
    .filter((l) => l[0] === "?")
    .map((l) => {
      const [say, then] = put(l).slice(2).split(" > ");
      return { say, then: then.split(" | ").map(toLine) };
    });
  return { id, day, lines, ...(ask.length && { ask }) };
}
// Another one every day, so the same scene doesn't come twice in a row.
const turn = (list: Scene[], day: string, more = 0) => list[(dayNumber(day) + more) % list.length];
const hours = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return m ? `${h} hours ${m} minutes` : `${h} hours`;
};

// Everything there is to talk about now that isn't in the log yet, in order.
// "star" is today's bias and "worker" says who has a job.
export function fresh(f: Facts, s: ChatSave, star: number, worker: (job: Job) => number): Talk[] {
  const day = f.today;
  const out: Talk[] = [];
  const add = (id: string, scene: Scene | undefined, fill?: Record<string, string>) => {
    if (scene && !s.log.some((t) => t.id === id) && !out.some((t) => t.id === id)) out.push(talk(id, day, scene, fill));
  };
  const calm = f.left !== null && f.left >= 0 && f.left <= 1; // nobody nags right before the exam

  add("hello", SCENES.hello);
  if (f.hour >= 5) {
    if (f.left === 0) add(`exam-${day}`, SCENES.exam);
    else if (f.left === 1) add(`eve-${day}`, SCENES.eve);
    else if (f.left === -1) add(`over-${day}`, SCENES.over);
    else if (f.mock) add(`mock-${day}`, SCENES.mock);
    else add(`morning-${day}`, turn(SCENES.morning, day), { left: String(f.left ?? "") });
    if (f.slept) add(`slept-${day}`, turn(f.slept >= 480 ? SCENES.slept.long : f.slept >= 390 ? SCENES.slept.fine : SCENES.slept.short, day), { slept: hours(f.slept) });
    if (f.missed && !calm) add(`missed-${day}`, turn(SCENES.missed, day));
    if (f.mission) add(`bias-${day}`, turn(SCENES.bias[star % SCENES.bias.length], day), { mission: missionText(f.mission.what) });
  }
  if ([3, 5, 7, 10, 14, 21, 30, 50, 100].includes(f.streak)) add(`streak-${f.streak}-${day}`, turn(SCENES.streak, day), { n: String(f.streak) });
  if (f.score) add(`score-${f.score.id}`, turn(f.score.best ? SCENES.best : SCENES.score, day), { skill: f.score.skill, score: f.score.text });
  if (f.essay) add(`essay-${f.essay.id}`, turn(SCENES.essay, day), { words: String(f.essay.words) });
  if (f.plush) add(`plush-${f.plush.id}`, f.plush.gold ? SCENES.gold : turn(SCENES.plush, day, sum(f.plush.id) % 5), { plush: f.plush.name.toLowerCase() });
  for (const r of f.records) add(r.id, turn(SCENES[r.game], day), { score: r.score.toLocaleString("en-US") });
  if (f.word) add(`word-${day}`, turn(SCENES.word, day), { word: f.word });
  for (const job of f.done) add(`done-${job}-${day}`, turn(SCENES.done[job], day), { her: `{${worker(job)}}` });
  if (f.mission?.done) add(`mission-${day}`, SCENES.thanks[star % SCENES.thanks.length]);
  if (f.hour >= 12 && !calm) add(`random-${day}`, turn(SCENES.random, day));
  if (f.full) add(`full-${day}`, turn(SCENES.full, day));
  else if (f.hour >= 18 && f.hour < 21 && f.waiting.length && !calm) {
    const job = f.waiting[sum(day) % f.waiting.length];
    add(`late-${day}`, turn(SCENES.late, day), { job: jobName(job), her: `{${worker(job)}}` });
  }
  if (f.hour >= 21) add(`night-${day}`, turn(SCENES.night, day));
  return out;
}

/* ---------- Bias of the day ---------- */
// Everyone gets a turn before it starts again.
export const biasOf = <T,>(all: T[], day: string): T | undefined => all[dayNumber(day) % (all.length || 1)];
const MISSIONS: Record<Mission["what"], string> = {
  reading: "do your reading",
  listening: "do your listening",
  writing: "do your writing",
  speaking: "do your speaking",
  mistakes: "go through your mistakes",
  sleep: "go to bed on time",
  word: "learn the word of the day",
};
export const jobName = (job: Job) => (job === "mistakes" ? "mistake review" : job);
export const missionText = (what: Mission["what"]) => MISSIONS[what];
export const pickMission = (day: string, jobs: Job[]): Mission["what"] => {
  const all: Mission["what"][] = [...jobs.filter((j) => j !== "sleep"), "word"];
  return all[sum(day) % all.length];
};

/* ---------- Your status ---------- */
export const STATUSES = Object.keys(SCENES.status);
export const setStatus = (text: string, day: string, id: string) => (s: ChatSave): ChatSave => {
  const say = text.trim().slice(0, LONGEST_STATUS);
  if (!say) return { ...s, status: null };
  const scenes = Object.hasOwn(SCENES.status, say) ? SCENES.status[say] : SCENES.anyStatus;
  const answer = talk(id, day, scenes[sum(id) % scenes.length]);
  return { ...heard({ ...answer, lines: [{ by: YOU, text: say }, ...answer.lines] })(s), status: { text: say, day } };
};
