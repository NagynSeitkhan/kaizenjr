// The song catcher: names of songs you heard on the world radio. Only the ones you pressed the
// heart on, nobody counts what you listen to. No server code in here.
export const SONGS = "songs"; // its row in FunSave
const MOST = 500;
export interface Song {
  id: string;
  at: number;
  song: string; // "Artist - Title", the way the station writes it
  station: string;
}
export interface Songs {
  v: 1;
  list: Song[]; // the newest first
}
export function readSongs(x: unknown): Songs {
  const s = (x && typeof x === "object" ? x : {}) as Partial<Songs>;
  const once = new Set<string>();
  return {
    v: 1,
    list: (Array.isArray(s.list) ? s.list : [])
      .filter((g) => g && typeof g.id === "string" && Number.isFinite(g.at) && typeof g.song === "string" && g.song && typeof g.station === "string" && !once.has(g.id) && once.add(g.id))
      .map((g) => ({ id: g.id, at: g.at, song: g.song.slice(0, 200), station: g.station.slice(0, 60) }))
      .slice(0, MOST),
  };
}
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
export const hasSong = (s: Songs, song: string) => s.list.some((g) => same(g.song, song));
export const addSong = (g: Song) => (s: Songs): Songs => (s.list.some((x) => x.id === g.id) || hasSong(s, g.song) ? s : { ...s, list: [g, ...s.list].sort((a, b) => b.at - a.at).slice(0, MOST) });
export const dropSong = (id: string) => (s: Songs): Songs => ({ ...s, list: s.list.filter((g) => g.id !== id) });
export const onSpotify = (song: string) => `https://open.spotify.com/search/${encodeURIComponent(song.replace(/\s+-\s+/, " ").replace(/\s*\([^)]*\)/g, "").trim() || song)}`;

const SIGNS: Record<string, string> = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " " };
const sign = (n: number) => (n > 31 && n < 0x110000 ? String.fromCodePoint(n) : " ");
// What a station writes about itself between the sound: StreamTitle='Artist - Title';
export function readTitle(text: string): string | null {
  const raw = /StreamTitle='([\s\S]*?)';/.exec(text)?.[1];
  if (!raw) return null;
  const title = raw
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => sign(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => sign(Number(d)))
    .replace(/&([a-z]+);/gi, (all, n) => SIGNS[n.toLowerCase()] ?? all)
    .replace(/ - Classic Vinyl on walmradio\.com$/i, "")
    .replace(/[\s\u0000-\u001f]+/g, " ")
    .replace(/^\s*(?:unknown(?: artist)?)?\s*-\s+/i, "")
    .replace(/\s+-\s*$/, "")
    .trim();
  return title.length < 2 || /^(unknown|untitled|advert\w*|commercial\w*|n\/a|https?:\S+)$/i.test(title) ? null : title.slice(0, 200);
}
