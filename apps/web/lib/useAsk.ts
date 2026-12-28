"use client";

import { useEffect, useState } from "react";
import { store } from "./stage";

// Something from outside that several boxes on a page want. It's asked for once, and
// this device remembers it for a while, so a new page has it right away.
export type Answer<T> = { state: "asking" } | { state: "none" } | { state: "here"; value: T; at: number };
export function askOnce<T>(url: string, name: string, keep: number) {
  const box = store<Answer<T>>({ state: "asking" });
  let busy = false;
  async function ask() {
    const now = box.get();
    if (busy || document.hidden || (now.state === "here" && Date.now() - now.at < keep)) return;
    busy = true;
    try {
      const r = await fetch(url, { redirect: "manual" });
      const value: T | null = r.ok ? await r.json() : null;
      if (value) {
        box.set({ state: "here", value, at: Date.now() });
        localStorage.setItem(name, JSON.stringify({ at: Date.now(), value }));
      } else if (box.get().state !== "here") box.set({ state: "none" });
    } catch {
      if (box.get().state === "asking") box.set({ state: "none" });
    }
    busy = false;
  }
  return function useAnswer(): Answer<T> {
    const [answer, set] = useState<Answer<T>>({ state: "asking" });
    useEffect(() => {
      if (box.get().state !== "here")
        try {
          const kept = JSON.parse(localStorage.getItem(name) ?? "null");
          if (kept && Date.now() - kept.at < keep && Date.now() >= kept.at) box.set({ state: "here", ...kept });
        } catch {}
      set(box.get());
      const off = box.subscribe(() => set(box.get()));
      void ask();
      const timer = setInterval(ask, 5 * 60_000);
      return () => {
        off();
        clearInterval(timer);
      };
    }, []);
    return answer;
  };
}
