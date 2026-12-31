// Moods: one color a day, on the second map of the year in pixels. Red days get no jokes, and
// nobody says anything about how many there are. No server code in here.
export const MOOD = "mood"; // its row in FunSave
export const FROM = "2027-01-01";
export const WORDS = 80;

export type Level = 1 | 2 | 3 | 4 | 5;
// The best first, the way you pick them. In the black and white look the page uses others (home.css).
export const MOODS: { m: Level; name: string; color: string }[] = [
  { m: 5, name: "Amazing", color: "#3b82f6" },
  { m: 4, name: "Good", color: "#35b15f" },
  { m: 3, name: "Okay", color: "#ffd23f" },
  { m: 2, name: "Meh", color: "#ff9330" },
  { m: 1, name: "Bad", color: "#e23b4a" },
];
export const moodOf = (m: Level) => MOODS.find((x) => x.m === m)!;
export interface Mood {
  m: Level;
  note?: string;
}
export interface MoodSave {
  v: 1;
  days: Record<string, Mood>;
}
const isDay = (d: string) => /^\d{4}-\d\d-\d\d$/.test(d) && d >= FROM;
export const isLevel = (m: unknown): m is Level => MOODS.some((x) => x.m === m);
export const tidy = (text: string) => text.replace(/\s+/g, " ").trim().slice(0, WORDS);
export function readMood(x: unknown): MoodSave {
  const s = (x && typeof x === "object" ? x : {}) as Partial<MoodSave>;
  return {
    v: 1,
    days: Object.fromEntries(
      Object.entries(s.days && typeof s.days === "object" ? s.days : {})
        .filter(([d, t]) => isDay(d) && isLevel(t?.m))
        .map(([d, t]) => [d, { m: t.m, ...(typeof t.note === "string" && tidy(t.note) && { note: tidy(t.note) }) }])
    ),
  };
}
// Another color keeps the words.
export const feel = (day: string, m: Level) => (s: MoodSave): MoodSave => ({ ...s, days: { ...s.days, [day]: { ...s.days[day], m } } });
export const say = (day: string, text: string) => (s: MoodSave): MoodSave => {
  const had = s.days[day];
  return had ? { ...s, days: { ...s.days, [day]: { m: had.m, ...(tidy(text) && { note: tidy(text) }) } } } : s;
};
export const forget = (day: string) => (s: MoodSave): MoodSave => ({ ...s, days: Object.fromEntries(Object.entries(s.days).filter(([d]) => d !== day)) });
export const putBack = (day: string, had: Mood) => (s: MoodSave): MoodSave => ({ ...s, days: { ...s.days, [day]: had } });

// Until noon it asks about yesterday, if that one is empty. A day is hard to judge before it's
// over, and at 1 AM "today" is still yesterday.
export const askAbout = (s: MoodSave, today: string, yesterday: string, hour: number) => (hour < 12 && yesterday >= FROM && !s.days[yesterday] ? yesterday : today);

// A year that didn't happen yet, to see what the map will look like.
export function pretendMoods(days: string[]): Record<string, Mood> {
  let seed = 20270;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let at = 3.4;
  return Object.fromEntries(
    days.map((d) => {
      at = Math.min(5, Math.max(1, at + (3.6 - at) * 0.35 + (r() - 0.5) * 3.2));
      return [d, { m: Math.round(at) as Level, note: "Made up" }];
    })
  );
}

const NUM = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven"];
// "Three good days, two okay and one bad." for Wrapped.
export function inWords(moods: (Level | 0)[]): string {
  const parts = MOODS.map(({ m, name }) => ({ n: moods.filter((x) => x === m).length, name: name.toLowerCase() })).filter((x) => x.n);
  const text = parts.map(({ n, name }, i) => `${NUM[n] ? (i ? NUM[n].toLowerCase() : NUM[n]) : n} ${name}${i ? "" : n === 1 ? " day" : " days"}`);
  return `${text.length < 2 ? text.join("") : `${text.slice(0, -1).join(", ")} and ${text.at(-1)}`}.`;
}
