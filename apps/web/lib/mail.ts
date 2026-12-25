// Letters from the squad. They're worked out from what really happened
// (lib/mailbox.ts). Only the opened ones are saved, whole, so they stay even if
// what they're about gets deleted. No database in here, the browser uses it too.
export const MAIL = "mail"; // its row in FunSave

export interface Letter {
  id: string;
  day: string;
  job: string; // whose job it's about: she writes it. "" for all of them together
  title: string;
  text: string;
  gift: string; // something for the pixel room, or ""
}
export interface MailSave {
  v: 1;
  opened: Letter[];
}
const text = (x: unknown, max: number) => (typeof x === "string" ? x.slice(0, max) : "");
export const readMail = (x: unknown): MailSave => {
  const list = (x as Partial<MailSave> | null)?.opened;
  return {
    v: 1,
    opened: (Array.isArray(list) ? list : [])
      .filter((l) => l && typeof l.id === "string" && /^\d{4}-\d\d-\d\d$/.test(l.day))
      .map((l) => ({ id: l.id, day: l.day, job: text(l.job, 20), title: text(l.title, 120), text: text(l.text, 1000), gift: text(l.gift, 30) })),
  };
};
export const openLetter = (l: Letter) => (s: MailSave): MailSave => (s.opened.some((o) => o.id === l.id) ? s : { ...s, opened: [...s.opened, l] });
// Newest first. An opened letter stays as it was when it was read.
export function allLetters(found: Letter[], s: MailSave): Letter[] {
  const opened = new Set(s.opened.map((l) => l.id));
  return [...s.opened, ...found.filter((l) => !opened.has(l.id))].sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : a.id < b.id ? 1 : -1));
}
