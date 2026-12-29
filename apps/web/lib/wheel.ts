// The decision wheel. Everyone in the squad defends one option, and then the wheel decides.
// Bun likes to push it a little, but the winner is picked before that, and every option has
// the same chance. No server code in here.
export const FEWEST = 2;
export const MOST = 6; // one for everybody
export const LONGEST = 40;

export const tidy = (text: string) => text.replace(/\s+/g, " ").trim().slice(0, LONGEST);
// "pizza, sushi or ramen" is three. The same one twice is one.
export function readOptions(text: string, have: string[] = []): string[] {
  const out = [...have];
  for (const part of text.split(/[,;\n]|\s+or\s+/i)) {
    const one = tidy(part);
    if (one && !out.some((o) => o.toLowerCase() === one.toLowerCase())) out.push(one);
  }
  return out;
}

const LINES: string[][] = [
  ["[x]. i don’t need to explain it.", "[x]. it’s quiet and it works.", "i’ve thought about it. [x].", "[x]. the others are loud."],
  ["[x]!!! IT HAS TO BE [X]!!!", "I JUST MET [X] AND I WOULD DIE FOR IT!!!", "[X]! [X]! [X]! [X]!", "IF IT’S NOT [X] I’LL CRY (HAPPILY)!!!"],
  ["[x] is the only one with star quality.", "I have been [x] in a past life. Trust me.", "Everyone will talk about [x]. And about me.", "[x], obviously. Look at it. Look at me."],
  ["[x] sounds nice, and you deserve nice.", "I think [x] would hug you back.", "[x], sweetie. And drink some water.", "I have a warm feeling about [x]."],
  ["[x] wins in 14 of my 15 spreadsheets", "statistically, [x]. I made the statistics", "[x]. I already bet on it", "I ran the numbers. they ran to [x]"],
  ["[x] smells the best", "is [x] a carrot. then why not", "[x]. i licked it so it’s ours", "i choose [x] because of the shape"],
];
const hash = (text: string) => [...text].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0, 7);
export const pitch = (who: number, option: string) => {
  const list = LINES[who % LINES.length];
  return list[hash(option) % list.length].replace(/\[x\]/g, option).replace(/\[X\]/g, option.toUpperCase());
};
const WON = ["good.", "YESSSSS!!! I KNEW IT!!! I KNEW IT!!!", "I accept this on behalf of my face.", "Oh, how lovely. Have fun, sweetie.", "as calculated", "i win. what do i win"];
export const cheer = (who: number) => WON[who % WON.length];
const AGAIN = ["so you already knew what you wanted.", "OOOOH YOU HAVE A FAVORITE!!!", "The wheel is offended. So am I.", "That’s okay, listen to your heart.", "that’s one data point: you don’t want it", "ok it goes in my mouth now"];
export const tease = (who: number) => AGAIN[who % AGAIN.length];

// Who defends what: another order every time the options change, and nobody twice.
export function defenders(options: string[], members: number[]): number[] {
  if (!members.length) return options.map(() => 0);
  const order = [...members].sort((a, b) => hash(`${a}${options.join("|")}`) - hash(`${b}${options.join("|")}`));
  return options.map((_, i) => order[i % order.length]);
}
export interface Spin {
  at: number; // who wins
  first: number; // where it stops before Bun pushes it, the same when he behaves
  off: number; // -0.35 to 0.35 of a slice, so it doesn't always stop in the middle
}
export function spin(n: number, luck: () => number = Math.random): Spin {
  const at = Math.floor(luck() * n);
  const cheats = luck() < 0.22;
  return { at, first: cheats ? (at + 1) % n : at, off: (luck() - 0.5) * 0.7 };
}
// How far to turn, in degrees and always forward, until slice "at" is under the arrow on top.
export function turnTo(from: number, at: number, off: number, n: number, rounds: number): number {
  const slice = 360 / n;
  const want = (((-(at + 0.5 + off) * slice) % 360) + 360) % 360;
  const now = ((from % 360) + 360) % 360;
  return from + ((want - now + 360) % 360) + rounds * 360;
}
// Which slice the arrow points at.
export const under = (turn: number, n: number) => Math.floor(((((-turn % 360) + 360) % 360) / 360) * n) % n;
