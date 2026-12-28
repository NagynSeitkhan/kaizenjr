import { draw, type Picture } from "@/lib/pixels";
import { depth, GLASS, HEIGHT, itemOf, WALL, WIDTH, type Placed } from "@/lib/room";

// What the squad does with your furniture. Every place says where the feet are, in the
// thing's own pixels, and what people say about whoever is there.
export const TALL = 31;
export const BODY = 22; // how wide someone's box is
export const LYING = 0.85; // a bit smaller, so a big head fits on the pillow (also in home.css)
export type Prop = "boba" | "books" | "note" | "z";
interface Seat {
  x: number; // the middle of the person
  y: number; // the feet
  pose?: "sit" | "lie"; // without it they stand
  behind?: true; // the thing is in front of them
  cover?: number; // from this row on the thing is in front of them
  blanket?: true;
  looks?: "left"; // when it isn't flipped
  prop?: Prop;
  music?: true; // someone plays here when the radio is on
  bed?: true; // good for a whole night
  busy?: true; // moves a little
  says: string[]; // after the name
}
export const BLANKET: { at: [number, number]; picture: Picture } = { at: [27, -1], picture: draw(19, 23, "P0,3,19,20 P2,1,15,3 P5,0,9,2 l0,3,3,20 p7,6,3,3 p14,8,3,3 p9,13,3,3 p14,18,3,3 p5,18,2,3") };

const beside = (w: number, h: number, side: "left" | "right", more: Partial<Seat> & { says: string[] }): Seat => ({ x: side === "left" ? -6 : w + 6, y: h + 2, ...(side === "right" ? { looks: "left" as const } : {}), ...more });
const SEATS: Record<string, Seat[]> = {
  bed: [{ x: 23, y: 24, pose: "lie", blanket: true, prop: "z", bed: true, says: ["is taking a nap. Do not disturb.", "said “five minutes”. That was an hour ago.", "is testing the bed. For science."] }],
  sofa: [
    { x: 12, y: 21, pose: "sit", cover: 15, bed: true, says: ["is on the sofa and has no plans to leave.", "took the good side of the sofa."] },
    { x: 30, y: 21, pose: "sit", cover: 15, bed: true, looks: "left", says: ["has melted into the sofa.", "took the other good side of the sofa."] },
  ],
  chair: [{ x: 11, y: 22, pose: "sit", cover: 15, bed: true, says: ["looks like a villain in that armchair.", "has the armchair now. It’s a throne."] }],
  beanbag: [{ x: 10, y: 15, pose: "sit", cover: 9, bed: true, says: ["sank into the beanbag. Send help.", "can’t get out of the beanbag and pretends it’s a choice."] }],
  desk: [{ x: 31, y: 22, behind: true, looks: "left", busy: true, says: ["is studying. Well, the laptop is open.", "is typing very fast and saying nothing."] }],
  piano: [{ x: 19, y: 13, behind: true, prop: "note", music: true, busy: true, says: ["is playing the one song everyone knows.", "is on the keyboard, eyes closed, very emotional."] }],
  drums: [{ x: 18, y: 15, behind: true, prop: "note", music: true, busy: true, says: ["is on the drums. Sorry, neighbours.", "found the drums. It was nice and quiet before."] }],
  table: [
    beside(26, 13, "left", { x: -7, prop: "boba", says: ["is having tea, very politely.", "is waiting for someone to bring cake."] }),
    beside(26, 13, "right", { x: 33, prop: "boba", says: ["came for the tea and stayed for the gossip.", "is drinking tea with one finger up."] }),
  ],
  tv: [
    beside(36, 29, "left", { says: ["is watching one more episode. The last one. Really.", "is choosing what to watch. Still."] }),
    beside(36, 29, "right", { says: ["already told everyone how the show ends.", "came to watch and is now talking over it."] }),
  ],
  arcade: [
    beside(24, 43, "left", { busy: true, says: ["is one point away from the high score.", "is winning at the arcade, and tells everyone."] }),
    beside(24, 43, "right", { says: ["wants a turn at the arcade. Now.", "is giving arcade advice that nobody asked for."] }),
  ],
  shelf: [beside(25, 42, "left", { prop: "books", says: ["is reading. Page 3, for an hour.", "is sorting the books by color. Again."] })],
  vending: [beside(24, 42, "right", { prop: "boba", says: ["is buying a drink with imaginary money.", "pressed all the buttons at once."] })],
  fridge: [beside(18, 28, "left", { says: ["is looking in the fridge for the fourth time.", "hopes that new food has appeared in the fridge."] })],
  vanity: [beside(28, 37, "right", { says: ["is fixing hair that was already perfect.", "is practising an award speech in the mirror."] })],
  plant: [beside(19, 32, "right", { says: ["is telling the plant a secret.", "asked the plant for advice. It’s thinking."] })],
  tree: [beside(26, 42, "left", { says: ["is guarding the tree.", "is counting the decorations. One is missing."] })],
  lamp: [beside(15, 42, "right", { says: ["found the best light in the room.", "is posing under the lamp."] })],
  cat: [beside(18, 10, "left", { says: ["is petting the cat. The cat allows it.", "is trying to impress the cat."] })],
  bunny: [beside(12, 17, "right", { says: ["is having a serious talk with the plush bunny.", "says the plush bunny blinked."] })],
  radio: [beside(18, 12, "right", { music: true, prop: "note", says: ["is in charge of the music.", "is guarding the boombox from bad taste."] })],
  "rug-heart": [{ x: 21, y: 26, pose: "lie", says: ["is lying on the rug and thinking about life."] }],
  "rug-round": [{ x: 29, y: 25, pose: "lie", says: ["is lying on the rainbow rug. Everything is fine."] }],
  "rug-check": [{ x: 24, y: 25, pose: "lie", says: ["is lying on the rug like a chess piece that lost."] }],
  guitar: [{ x: 6, y: 0, music: true, prop: "note", says: ["is looking at the guitar and feeling talented."] }],
  disco: [{ x: 8, y: 0, busy: true, says: ["is dancing under the disco ball. There’s no party. Yet."] }],
};
const PARTY: Record<string, Seat[]> = {
  "party-cake": [
    beside(32, 34, "left", { x: -12, busy: true, says: ["is singing “Happy Birthday”. Almost in tune.", "is waiting for the cake to be cut. Very patiently. Kind of."] }),
    beside(32, 34, "right", { x: 44, busy: true, says: ["ate one strawberry. Nobody saw it.", "wants the piece with the most cream."] }),
    { x: 16, y: 24, behind: true, says: ["is guarding the cake.", "counts the candles again, just to be sure.", "took a photo of the cake. And then forty more."] },
  ],
  "party-balloons": [beside(21, 46, "right", { says: ["is holding on to the balloons, so they don’t fly away.", "wants to know if one balloon would be missed."] })],
  "nauryz-table": [
    { x: 9, y: 15, behind: true, busy: true, says: ["is eating baursak number seven.", "says that baursak isn’t a meal, so it doesn’t count."] },
    { x: 38, y: 15, behind: true, says: ["is pouring tea for everyone. Half a cup, so there’s always more.", "is having a second bowl of Nauryz kozhe. It would be rude not to.", "knows all seven things in the kozhe by heart."] },
    beside(50, 21, "right", { x: 62, says: ["took a baursak for the road. The road is the sofa."] }),
  ],
  "nauryz-dombra": [{ x: 6, y: 0, music: true, busy: true, prop: "note", says: ["is playing the dombra. Two strings are enough.", "learned one kui and plays it all day."] }],
  "nauryz-tulips": [beside(15, 21, "right", { says: ["is smelling the tulips. It’s finally spring."] })],
};
const SLEEPS: Record<string, string> = {
  bed: "got the bed tonight. Nobody knows how.",
  sofa: "is asleep on the sofa.",
  chair: "fell asleep in the armchair.",
  beanbag: "is asleep in the beanbag. Tomorrow the back will hurt.",
};

export interface Place {
  key: string;
  item: string;
  seat: Seat;
  x: number; // the left side of the person's box
  y: number;
  z: number;
  left: boolean;
  flip: boolean;
}
export const isParty = (p: Place) => Object.hasOwn(PARTY, p.item);
export const WINDOW = "window";
const LOOKING: Seat = { x: 0, y: 0, says: ["is looking out of the window.", "is waving at a pigeon."] };
// Everywhere someone could be right now.
export function placesIn(placed: Placed[]): Place[] {
  const all = placed.flatMap((p) =>
    (SEATS[p.id] ?? PARTY[p.id] ?? []).flatMap((seat, n): Place[] => {
      const i = itemOf(p.id)!;
      const base = p.y + i.h;
      const z = depth(p, placed);
      // A cat on the shelf is out of reach.
      if (i.kind === "small" && (base < WALL + 6 || z > base * 2 + 11 || placed.some((q) => itemOf(q.id)!.kind === "floor" && z === (q.y + itemOf(q.id)!.h) * 2 + 11))) return [];
      const x = p.x + (p.flip ? i.w - seat.x : seat.x) - BODY / 2;
      const y = i.kind === "wall" ? WALL + 8 : Math.min(HEIGHT - 1, p.y + seat.y);
      if (x < -2 || x > WIDTH - BODY + 2) return [];
      const on = seat.pose || seat.behind;
      return [{ key: `${p.id} ${n}`, item: p.id, seat, x, y, z: !on || i.kind === "rug" ? y * 2 + 10 : seat.behind ? z - 1 : z + 1, left: (seat.looks === "left") !== p.flip, flip: p.flip }];
    })
  );
  return [...all, { key: WINDOW, item: WINDOW, seat: LOOKING, x: GLASS.x + GLASS.w / 2 - BODY / 2, y: WALL + 7, z: (WALL + 7) * 2 + 10, left: false, flip: false }];
}
export function saysOf(place: Place, asleep: boolean, n = 0): string {
  return (asleep && SLEEPS[place.item]) || place.seat.says[n % place.seat.says.length];
}
