// The stations on the dial in the pixel room, from west to east. Real ones, from the free list
// at radio-browser.info, which also knows their address today. All of them played on
// December 28, 2026. SomaFM only plays on its own pages, so it isn't here. No server code in here.
export interface Spot {
  id: string; // in that list
  name: string;
  place: string;
  plays: string;
  closed?: true; // doesn't let a page read its sound, so it can't play in Edge (see liveRadio.ts)
}
export interface Station extends Spot {
  url: string;
  home: string; // the station's own page, "" if it has none
}
const s = (id: string, name: string, place: string, plays: string, closed?: true): Spot => ({ id, name, place, plays, ...(closed && { closed }) });
export const DIAL: Spot[] = [
  s("dd02972f-8d91-449d-8d64-bd636a4a9ed0", "KEXP", "Seattle", "indie and everything else"),
  s("d1a54d2e-623e-4970-ab11-35f7b56c5ec3", "Classic Vinyl HD", "New York", "old records", true),
  s("26312cb9-40de-4fa8-bb23-20a742e94d7b", "Seyðisfjörður Community Radio", "a small town in Iceland", "whatever they feel like"),
  s("478fd7f4-dc36-11e9-a8ba-52543be04c81", "Smooth Chill", "London", "quiet evenings"),
  s("8890f793-36f4-4218-8f53-3d34a75db66a", "Radio Classique", "Paris", "classical"),
  s("57c2fbb7-4f55-4857-8cb0-876f07809a38", "Made in Italy", "Italy", "Italian pop"),
  s("794cc597-df09-49e6-959c-2dfe1ffa98ff", "Power FM", "Istanbul", "hits"),
  s("3aa2641c-45aa-4ee8-b1e2-1b397fac47e5", "Qazaq radiosy", "Kazakhstan", "talk and folk, in Kazakh"),
  s("21745b17-764e-471a-ae34-5f92c88e7e34", "Shalqar", "Kazakhstan", "talk and music, in Kazakh"),
  s("8d19ab98-ff22-440c-af05-0b1669b8a2ba", "((beu))", "Almaty", "modern Kazakh music", true),
  s("465e8c27-0340-4e2b-a067-3319f55cdbff", "Palmera Blanca", "Almaty", "lo-fi and synths"),
  s("a9c1d385-48ed-4e6c-b235-0d4f2e383916", "Radio Bulbul", "online", "Kazakh songs"),
  s("0db90d9a-4ecc-450c-b8fa-695405b24587", "Bollywood 2010s", "online", "Bollywood"),
  s("2a81bde3-9c8f-44a7-8674-dd57510040f1", "VERTHI", "Seoul", "Korean indie and city pop"),
  s("24163c48-89c6-4d34-99b7-a3c2e9d4cadd", "yojosuknam", "Korea", "lo-fi, jazz and gugak"),
  s("7e0188a0-b332-405d-af8f-57da3223369b", "Listen.moe", "online", "K-pop", true),
  s("7a72aa80-3902-4d73-a548-db81ac780240", "Big B Radio", "online", "K-pop"),
  s("2e53ff8e-1d21-4e04-b0e9-f68257c4e7e9", "Only Hits K-Pop", "online", "K-pop"),
  s("90cbb60b-5a04-4e3a-aa30-5dc9307070e7", "BOX", "online", "Japanese city pop", true),
  s("9d4aa07b-f080-4d6c-87e8-15c080c72dd2", "Miku Radio", "online", "Vocaloid"),
];
/* eslint-disable-next-line @typescript-eslint/no-explicit-any */
export function readStations(list: any): Station[] {
  const found = new Map((Array.isArray(list) ? list : []).map((x) => [x?.stationuuid, x]));
  const web = (x: unknown) => (typeof x === "string" && /^https?:\/\/[^\s"'<>]+$/i.test(x.trim()) ? x.trim() : "");
  return DIAL.flatMap((spot) => {
    const x = found.get(spot.id);
    const url = web(x?.url_resolved);
    // The dashboard is https, so a browser wouldn't play the others.
    return x?.lastcheckok && url.startsWith("https://") && !x.hls ? [{ ...spot, url, home: web(x.homepage) }] : [];
  });
}
