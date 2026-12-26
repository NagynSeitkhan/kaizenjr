"use client";

import { useEffect, useRef } from "react";
import { useDash } from "@/components/Dash";
import { artStore, doneHere, feed, newsStore, petStore, type Character, type News, type Outfit, type Pet } from "@/lib/stage";

// Today's habits: the real pet page in its small view, so ticks here and there
// are the same save. It also says what the pet looks like, which is why pages
// that only show the pet have it too, hidden. It sets its own height.
export function PetFrame({ hidden }: { hidden?: boolean }) {
  const { look, night } = useDash();
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const listen = (e: MessageEvent) => {
      if (!frame.current || e.source !== frame.current.contentWindow || e.origin !== window.location.origin) return;
      if (e.data?.type === "pet") {
        petStore.set(e.data.pet as Pet);
        listening = true;
        waiting.splice(0).forEach(tellPet);
      }
      if (e.data?.type === "art") artStore.set(e.data.parts as Character[]);
      if (e.data?.type === "news") hear(e.data.list as News);
      if (e.data?.type === "ate") {
        const at = frame.current.getBoundingClientRect();
        const from = hidden ? { left: innerWidth / 2 - 100, top: innerHeight * 0.65 } : { left: at.left + e.data.left, top: at.top + e.data.top };
        const pet = petStore.get();
        feed({ text: e.data.text, ...from, last: e.data.last && !!pet && pet.done >= pet.total, who: e.data.who });
      }
    };
    // The page asks for news less often when nobody is here, so say when someone is.
    let told = 0;
    const here = () => {
      if (Date.now() - told < 30_000) return;
      told = Date.now();
      tellPet({ type: "awake" });
    };
    window.addEventListener("message", listen);
    window.addEventListener("pointermove", here, { passive: true });
    window.addEventListener("keydown", here);
    return () => {
      window.removeEventListener("pointermove", here);
      window.removeEventListener("keydown", here);
      window.removeEventListener("message", listen);
      listening = false;
    };
  }, [hidden]);

  // Asks again in case it spoke before this page was listening, and hands it the new colors.
  useEffect(() => {
    frame.current?.contentWindow?.postMessage({ type: "hello" }, window.location.origin);
  }, [look, night]);

  return <iframe ref={frame} className="habits" src="/fun/habit-pet.html?today" title="Today's habits" hidden={hidden} />;
}

// Tasks and deadlines finished on another device get eaten here too.
function hear(news: News) {
  const before = newsStore.get();
  if (before?.stamp === news.stamp) return;
  const newest = Math.max(0, ...(before?.done ?? []).map((d) => d.at));
  const fresh = before ? news.done.filter((d) => d.at > newest && !doneHere.has(d.id)) : [];
  for (const d of fresh.slice(0, 3)) {
    const row = document.querySelector(`.item[data-id="${CSS.escape(d.id)}"] .name`)?.getBoundingClientRect();
    feed({ text: d.title, left: row?.left ?? innerWidth / 2 - 100, top: row?.top ?? innerHeight * 0.65 });
  }
  newsStore.set(news);
}

const tellPet = (message: object) =>
  document.querySelector<HTMLIFrameElement>("iframe.habits")?.contentWindow?.postMessage(message, window.location.origin);
// For news that shouldn't get lost when the pet isn't on this page or still loading.
let listening = false;
const waiting: object[] = [];
const tellPetWhenReady = (message: object) => void (listening ? tellPet(message) : waiting.push(message));
export const wroteEssay = (kind: string, day: string) => tellPetWhenReady({ type: "wrote", kind, day });
export const essayBand = (id: string, day: string, band: number, note: string) => tellPetWhenReady({ type: "band", id: `essay-${id}`, day, band, note });
export const askForNewLine = () => tellPet({ type: "poke" });
export const dress = (change: { do: string; who?: string | null; item?: string; on?: boolean; color?: string | null; id?: string; name?: string; outfit?: Outfit }) => tellPetWhenReady({ type: "dress", ...change });
export const goToSleep = (on: boolean) => tellPet({ type: "sleep", on });
