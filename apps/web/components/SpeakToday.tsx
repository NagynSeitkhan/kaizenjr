"use client";

import { useSyncExternalStore } from "react";
import { artStore, petStore } from "@/lib/stage";

// Once a day, whoever has the speaking job asks you something. The answer
// happens on the speaking page, which also tells the pet when you're done.
export function SpeakToday({ question, subjects, done }: { question: string; subjects: string[]; done: number[] }) {
  const pet = useSyncExternalStore(petStore.subscribe, petStore.get, petStore.server);
  const art = useSyncExternalStore(artStore.subscribe, artStore.get, artStore.server);
  const src = art.find((c) => c.id === pet?.asks?.who)?.src;
  const face = pet?.asks?.face;
  const all = done.length === 3;
  return (
    <section className="panel speak" aria-labelledby="speakH">
      <h2 id="speakH">Speaking today</h2>
      <div className={`asks${src || face ? "" : " alone"}`}>
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" />
        ) : face ? (
          <svg className="asker" viewBox="-120 -248 240 262" aria-hidden="true" dangerouslySetInnerHTML={{ __html: face }} />
        ) : null}
        <p className="says">{all ? "You did all three parts today. I’m so proud!" : `${question}. Tell me!`}</p>
      </div>
      <p className="sub">{all ? "New questions tomorrow." : `Part 1 is about ${listOf(subjects.map((s) => s.toLowerCase()))}.${done.length ? ` Done so far: ${listOf(done.map((p) => `Part ${p}`))}.` : ""}`}</p>
      <a className={`btn${all ? " plain" : ""}`} href="/fun/speaking-roulette.html">
        {all ? "Listen back" : done.length ? "Do the rest" : "Answer"}
      </a>
    </section>
  );
}
const listOf = (l: string[]) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} and ${l[l.length - 1]}`);
