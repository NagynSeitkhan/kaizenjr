"use client";

import { useEffect, useRef } from "react";
import { useDash } from "@/components/Dash";
import { artStore, feed, petStore, type Character, type Pet } from "@/lib/stage";

// Today's habits: the real pet page in its small view, so ticks here and there
// are the same save. It also says what the pet looks like, which is why pages
// that only show the pet have it too, hidden. It sets its own height.
export function PetFrame({ hidden }: { hidden?: boolean }) {
  const { look, night } = useDash();
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const listen = (e: MessageEvent) => {
      if (!frame.current || e.source !== frame.current.contentWindow || e.origin !== window.location.origin) return;
      if (e.data?.type === "pet") petStore.set(e.data.pet as Pet);
      if (e.data?.type === "art") artStore.set(e.data.parts as Character[]);
      if (e.data?.type === "ate") {
        const at = frame.current.getBoundingClientRect();
        const pet = petStore.get();
        feed({ text: e.data.text, left: at.left + e.data.left, top: at.top + e.data.top, last: !!pet && pet.done >= pet.total, who: e.data.who });
      }
    };
    window.addEventListener("message", listen);
    return () => window.removeEventListener("message", listen);
  }, []);

  // Asks again in case it spoke before this page was listening, and hands it the new colors.
  useEffect(() => {
    frame.current?.contentWindow?.postMessage({ type: "hello" }, window.location.origin);
  }, [look, night]);

  return <iframe ref={frame} className="habits" src="/fun/habit-pet.html?today" title="Today's habits" hidden={hidden} />;
}

const tellPet = (message: object) =>
  document.querySelector<HTMLIFrameElement>("iframe.habits")?.contentWindow?.postMessage(message, window.location.origin);
export const askForNewLine = () => tellPet({ type: "poke" });
export const goToSleep = (on: boolean) => tellPet({ type: "sleep", on });
