"use client";

import { useEffect, useMemo, useState } from "react";
import { memberOf, useBias, useMembers, usePet } from "@/components/Face";
import { CHAT, fresh, nameOf, readChat, withNames, type ChatSave, type Facts } from "@/lib/chat";
import type { Job } from "@/lib/jobs";
import { useSave, type Saved } from "@/lib/useSave";

// The chat on the front page and on its own page: what's saved, what happened
// since then, and who everyone is.
export function useChat(start: Facts, first: Saved<ChatSave>) {
  const { value, change, problem } = useSave(CHAT, readChat, first);
  const pet = usePet();
  const members = useMembers();
  const bias = useBias();
  const [facts, setFacts] = useState(start);

  // Something got done, or you came back to the page.
  const done = pet?.done;
  useEffect(() => {
    let gone = false;
    const ask = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const r = await fetch("/api/chat", { cache: "no-store", redirect: "manual" });
        if (r.ok && !gone) setFacts(await r.json());
      } catch {} // the old ones are fine
    };
    const soon = setTimeout(ask, 1800); // the pet saves first
    addEventListener("focus", ask);
    const often = setInterval(ask, 5 * 60_000);
    return () => {
      gone = true;
      clearTimeout(soon);
      clearInterval(often);
      removeEventListener("focus", ask);
    };
  }, [done]);

  const workers = pet?.workers;
  const star = bias?.n;
  const waiting = useMemo(() => {
    if (star === undefined || !workers) return [];
    const worker = (job: Job) => members.find((m) => m.who === workers[job])?.n ?? star;
    return fresh(facts, value, star, worker);
  }, [facts, value, star, JSON.stringify(workers), members.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const alone = !!pet && !pet.crew.length;
  const name = (n: number) => (alone ? pet.name : nameOf(value, members.length ? memberOf(members, n).n : n));
  return { value, change, problem, facts, waiting, members, bias, pet, name, tell: (text: string) => withNames(text, name) };
}
