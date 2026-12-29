import { YOU, type Talk } from "@/lib/chat";

// Now and then somebody sends a voice message in the group chat. The text decides everything,
// so nothing is saved and it's the same one tomorrow. No server code in here.
const hash = (text: string) => {
  let h = 7;
  for (const c of text) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0;
  return (Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0) >>> 3;
};
// Which line of a talk is one, or -1. About every third talk has one.
export function voiceIn(talk: Talk): number {
  const h = hash(talk.id);
  if (h % 3) return -1;
  const can = talk.lines.flatMap((l, i) => (l.by !== YOU && l.text.length >= 14 ? [i] : []));
  return can.length ? can[(h >>> 4) % can.length] : -1;
}
// The bars of the little picture, 0 to 1.
export const barsOf = (text: string, n = 22) => Array.from({ length: n }, (_, i) => 0.25 + (hash(`${text}${i}`) % 76) / 100);
