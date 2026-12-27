"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useDash } from "@/components/Dash";
import { Pixels } from "@/components/Sprite";
import { BADGES, type Art, type Found } from "@/lib/badges";
import { draw, type Picture } from "@/lib/pixels";
import { play } from "@/lib/sound";
import { newsStore, toast } from "@/lib/stage";

const ART: Record<Art, Picture> = {
  moon: draw(18, 18, "y@8.5,8.5,8 .@12.5,6,6.4 w14,2,2,2 w16,10,1,1 w11,8,1,1"),
  shoe: draw(20, 15, "P2,0,8,8 P2,7,16,5 p4,1,3,4 w1,12,18,3 r10,6,2,2 r13,7,2,2"),
  snow: draw(17, 17, "b7,0,3,17 b0,7,17,3 b2,2,3,3 b12,2,3,3 b2,12,3,3 b12,12,3,3 b4,4,2,2 b11,4,2,2 b4,11,2,2 b11,11,2,2 w7,7,3,3"),
  book: draw(20, 16, "V0,1,20,15 w1,0,9,13 w10,0,9,13 e9,0,2,13 e3,3,5,1 e3,6,5,1 e3,9,4,1 e12,3,5,1 e12,6,5,1 e12,9,3,1"),
  mic: draw(14, 20, "E@6.5,5.5,5.4 e4,2,2,2 e7,3,2,2 e5,6,2,2 e8,7,2,2 P3,10,8,3 V4,13,6,6 v5,13,1,6"),
  claw: draw(18, 19, "E8,0,2,6 y4,6,10,4 o4,9,10,1 E2,10,3,5 E13,10,3,5 E8,10,2,5 E4,14,2,3 E12,14,2,3 E8,14,2,4"),
  chat: draw(20, 17, "w0,0,20,12 w3,12,4,4 P5,4,3,3 P9,4,3,3 P13,4,3,3"),
  phone: draw(13, 20, "k0,0,13,20 b1,2,11,14 w2,3,3,3 P4,8,5,2 P5,10,3,1 P6,11,1,1 E5,17,3,2"),
  star: draw(19, 18, "y8,0,3,18 y0,6,19,4 y2,8,15,4 y4,10,11,5 y3,14,4,4 y12,14,4,4 .8,15,3,3 y6,3,7,4 w8,3,2,4"),
  clock: draw(18, 18, "P@8.5,8.5,8 w@8.5,8.5,6 k8,4,2,5 k8,8,5,2"),
  heart: draw(18, 16, "P2,0,5,2 P11,0,5,2 P0,2,18,6 P2,8,14,2 P4,10,10,2 P6,12,6,2 P8,14,2,2 w3,2,3,3"),
  cookie: draw(20, 15, "t@9.5,8,7.4 .5,12,10,3 n8,4,4,8 n9,2,2,10 w13,9,7,3 e14,10,5,1"),
};
const date = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric" });

const CUTE: Art[] = ["heart", "claw", "chat"]; // the brutal look doesn't mention these
export function BadgeWall({ got }: { got: Found[] }) {
  const { brutal } = useDash();
  const all = brutal ? BADGES.filter((b) => !CUTE.includes(b.art)) : BADGES;
  const days = new Map(got.map((f) => [f.id, f.day]));
  const mine = all.filter((b) => days.has(b.id)).sort((a, b) => (days.get(a.id)! < days.get(b.id)! ? 1 : -1));
  const rest = all.filter((b) => !days.has(b.id));
  return (
    <>
      <section className="panel" aria-labelledby="foundBadgesH">
        <h2 id="foundBadgesH">
          {mine.length} of {all.length} found
        </h2>
        {mine.length ? (
          <ul className="medals">
            {mine.map((b) => (
              <li key={b.id}>
                <span className="medal">
                  <Pixels picture={ART[b.art]} />
                </span>
                <h3>{b.name}</h3>
                <p>{b.say}</p>
                <p className="medal-day">{date(days.get(b.id)!)}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="sub">Nothing yet. Open the front page and live your life, they come by themselves.</p>
        )}
      </section>
      {rest.length > 0 && (
        <section className="panel" aria-labelledby="hiddenBadgesH">
          <h2 id="hiddenBadgesH">Still hidden</h2>
          <ul className="medals hidden-ones">
            {rest.map((b) => (
              <li key={b.id}>
                <span className="medal">
                  <Pixels picture={ART[b.art]} />
                </span>
                <h3>???</h3>
                <p>{b.hint}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

// Asks the server for new badges: on Today, after something was done, and on pages that
// are a badge by themselves.
export function useBadges() {
  const { weather, brutal } = useDash();
  const router = useRouter();
  const now = useRef({ weather, brutal, router });
  now.current = { weather, brutal, router };
  const ask = useRef(async (did = "") => {
    try {
      const { weather: w } = now.current;
      const r = await fetch("/api/badges", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ did, temp: w?.temp, wind: w?.wind, snowing: w?.falls === "snow" }) });
      const { found } = (await r.json()) as { found?: { name: string }[] };
      if (!found?.length) return;
      play("party");
      const cold = now.current.brutal;
      toast(
        found.length === 1 ? `${cold ? "Badge unlocked" : "Secret badge"}: ${found[0].name}!` : `${found.length} secret badges at once: ${found.slice(0, 2).map((f) => f.name).join(", ")}${found.length > 2 ? " and more" : ""}!`,
        () => now.current.router.push("/badges"),
        "See it"
      );
    } catch {} // next time
  });
  return ask.current;
}
export function BadgeCheck({ did = "", wait = 2500 }: { did?: string; wait?: number }) {
  const ask = useBadges();
  const news = useSyncExternalStore(newsStore.subscribe, newsStore.get, newsStore.server);
  const seen = useRef(news);
  useEffect(() => {
    const t = setTimeout(() => void ask(did), wait); // after the weather is here, and after the page is
    return () => clearTimeout(t);
  }, [ask, did, wait]);
  // Something on the list was just done. Give it time to be saved first.
  useEffect(() => {
    if (did || news === seen.current) return;
    const first = !seen.current;
    seen.current = news;
    if (first) return;
    const t = setTimeout(() => void ask(), 5000);
    return () => clearTimeout(t);
  }, [ask, did, news]);
  return null;
}
