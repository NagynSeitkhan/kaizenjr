// What you're listening to: the shapes, and what the squad says about it. No server
// code in here. Nothing about your songs is saved or counted: Spotify's rules don't
// allow making own statistics, so the top lists are Spotify's.
export interface Song {
  id: string;
  name: string;
  by: string[]; // artists, or the podcast
  album: string;
  cover: string | null;
  url: string; // on Spotify, every song has to link there
  ms: number;
  podcast?: true;
}
export type Now =
  | { is: "off" } // not connected
  | { is: "quiet" }
  | { is: "ad" }
  | { is: "wait"; seconds: number } // Spotify asked for a break
  | { is: "no"; why: string }
  | { is: "playing" | "paused"; song: Song; at: number };
export const RANGES = { short_term: "4 weeks", medium_term: "6 months", long_term: "A year" } as const;
export type Range = keyof typeof RANGES;
export interface Artist {
  id: string;
  name: string;
  picture: string | null;
  url: string;
}
export interface Top {
  songs: Song[];
  artists: Artist[];
}

const LINES: Record<number, string[]> = {
  0: ["ok. this one can stay.", "i’m not dancing. my foot is.", "turn it up a little. just a little.", "i liked it before you did."],
  1: ["THIS IS MY SONG!!! THEY’RE ALL MY SONG!!!", "LOUDER!!! I CAN STILL HEAR MYSELF!!!", "DANCE BREAK!!! RIGHT NOW!!! IN THE KITCHEN!!!", "I MADE UP A DANCE FOR THIS IN FOUR SECONDS!!!"],
  2: ["This is what plays when I walk into a room.", "I’m the center for this one. We voted. I voted.", "My hair moves on the beat. You’re welcome.", "Finally, something worthy of my outfit."],
  3: ["Sweetie, you have such good taste.", "Drink some water between songs, ok?", "This one feels like a hug to me.", "I’m saving this for our kitchen parties."],
  4: ["i made a dance chart. we’re all off by half a beat", "my formation has 6 arrows and nobody follows them", "calculating the perfect volume. it’s this one", "note to self: snacks after the chorus"],
  5: ["is this song about soup", "my ears are dancing. i can’t stop them", "i ate the tambourine", "hop hop hop. that’s the whole choreography"],
};
const PAUSED: [number, string][] = [
  [1, "FREEZE!!! NOBODY MOVE!!! I’M SO GOOD AT THIS!!!"],
  [5, "i’m frozen. there’s a carrot right there. please press play"],
  [2, "I froze in my best pose. Obviously."],
  [0, "we stopped mid-step. my leg is still up. hello?"],
];
const QUIET: [number, string][] = [
  [3, "It’s so quiet, sweetie. Put something on?"],
  [0, "silence. also a song, technically."],
  [5, "i can hear the fridge. it’s my favorite band"],
  [4, "songs right now: 0. dancers ready: 6"],
];
const FAVORITE: [number, string][] = [
  [1, "NEWJEANS!!! NEWJEANS!!! EVERYBODY UP!!!"],
  [5, "BUNNIES?? they’re singing to ME"],
  [2, "Everyone move. This is a matter of honor."],
];
const PODCAST: [number, string][] = [
  [4, "a podcast. i’m taking notes. mostly about snacks"],
  [0, "people talking. at least nobody’s screaming."],
];
export const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
export const isFavorite = (song: Song) => song.by.some((a) => /^(newjeans|njz)$/i.test(a.trim()));
export function reaction(now: Now, day: string): { by: number; text: string } {
  const pick = (list: [number, string][], from: string) => {
    const [by, text] = list[hash(from) % list.length];
    return { by, text };
  };
  if (now.is === "playing") {
    if (now.song.podcast) return pick(PODCAST, now.song.id);
    if (isFavorite(now.song)) return pick(FAVORITE, now.song.id);
    const h = hash(now.song.id);
    return { by: h % 6, text: LINES[h % 6][Math.floor(h / 6) % 4] };
  }
  if (now.is === "paused") return pick(PAUSED, now.song.id);
  if (now.is === "ad") return { by: 1, text: "AN AD!!! EVEN THE AD IS A BOP!!!" };
  return pick(QUIET, day);
}
// The countdown from five to one: who announces it, and how.
export const DRUMS: [number, string][] = [
  [4, "number one. the drum roll was my idea. here it is"],
  [2, "Number two. Almost the crown. Almost."],
  [0, "number three. respectable."],
  [3, "Number four! I’m so proud of it."],
  [1, "NUMBER FIVE!!! WE’RE STARTING!!!"],
];
export const clock = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;
