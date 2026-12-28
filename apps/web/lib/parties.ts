import { itemOf, freeSpot, type Placed } from "@/lib/room";

// Birthdays and debut days of the favourite groups, and Nauryz. On those days there's
// a party in the pixel room. Checked with two sources each on December 28, 2026
// (Wikipedia or Wikidata, and Kprofiles). NewJeans is five here, on purpose.
export const GROUPS: { name: string; debut: string; first?: true; members: [name: string, born: string][] }[] = [
  { name: "aespa", debut: "2020-11-17", members: [["Karina", "04-11"], ["Giselle", "10-30"], ["Winter", "01-01"], ["Ningning", "10-23"]] },
  { name: "ITZY", debut: "2019-02-12", members: [["Yeji", "05-26"], ["Lia", "07-21"], ["Ryujin", "04-17"], ["Chaeryeong", "06-05"], ["Yuna", "12-09"]] },
  { name: "NMIXX", debut: "2022-02-22", members: [["Lily", "10-17"], ["Haewon", "02-25"], ["Sullyoon", "01-26"], ["BAE", "12-28"], ["Jiwoo", "04-13"], ["Kyujin", "05-26"]] },
  { name: "MEOVV", debut: "2024-09-06", members: [["Sooin", "04-12"], ["Gawon", "04-27"], ["Anna", "11-17"], ["Narin", "08-15"], ["Ella", "12-01"]] },
  { name: "TWICE", debut: "2015-10-20", members: [["Nayeon", "09-22"], ["Jeongyeon", "11-01"], ["Momo", "11-09"], ["Sana", "12-29"], ["Jihyo", "02-01"], ["Mina", "03-24"], ["Dahyun", "05-28"], ["Chaeyoung", "04-23"], ["Tzuyu", "06-14"]] },
  // The first song came on July 22, the whole mini album on August 1.
  { name: "NewJeans", debut: "2022-07-22", first: true, members: [["Minji", "05-07"], ["Hanni", "10-06"], ["Danielle", "04-11"], ["Haerin", "05-15"], ["Hyein", "04-21"]] },
];

export interface Party {
  names: string[]; // whose birthday it is, or the group
  title: string;
  text: string;
  short: string; // for the speech bubble
}
const and = (list: string[]) => (list.length < 2 ? (list[0] ?? "") : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`);
// Everything there is to celebrate on a day like 2027-05-26.
export function partyOn(day: string): Party | null {
  const [year, date] = [Number(day.slice(0, 4)), day.slice(5)];
  const born = GROUPS.flatMap((g) => g.members.filter(([, d]) => d === date).map(([name]) => ({ name, group: g.name })));
  const debuts = GROUPS.filter((g) => g.debut.slice(5) === date && Number(g.debut.slice(0, 4)) < year);
  if (!born.length && !debuts.length) return null;
  const years = (g: (typeof GROUPS)[number]) => {
    const n = year - Number(g.debut.slice(0, 4));
    return `${n} ${n === 1 ? "year" : "years"} ago`;
  };
  const people = and(born.map((b) => `${b.name}’s`));
  const groups = and(debuts.map((g) => (g.first ? `${g.name} released their first song ${years(g)} today` : `${g.name} debuted ${years(g)} today`)));
  return {
    names: [...born.map((b) => b.name), ...debuts.map((g) => g.name)],
    title: born.length ? `It’s ${people} birthday!` : `${groups}!`,
    text: born.length
      ? `${and(born.map((b) => `${b.name} from ${b.group}`))}. ${debuts.length ? `And ${groups}. ` : ""}The squad baked a cake, and one strawberry is already missing.`
      : "The squad baked a cake, and one strawberry is already missing.",
    short: born.length ? `It’s ${people} birthday! We have cake!` : `${and(debuts.map((g) => g.name))} day! We have cake!`,
  };
}
// The spring new year, a holiday in Kazakhstan from March 21 to 23.
export const isNauryz = (day: string) => /-03-2[123]$/.test(day);

export type Hat = "party" | "nauryz" | null;
// What's in the room only on such a day. It finds its own place and is never saved.
export function guests(placed: Placed[], { cake, nauryz }: { cake: boolean; nauryz: boolean }): Placed[] {
  const all = [...placed];
  const extra: Placed[] = [];
  const flags = placed.some((p) => p.id === "flags");
  for (const id of [...(cake ? ["party-cake", "party-balloons", ...(flags ? [] : ["party-flags"])] : []), ...(nauryz ? ["nauryz-table", "nauryz-dombra", "nauryz-tulips"] : [])]) {
    const p = { id, ...freeSpot(itemOf(id)!, all), flip: false };
    all.push(p);
    extra.push(p);
  }
  return extra;
}
