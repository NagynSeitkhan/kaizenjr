"use client";

import Link from "next/link";
import { useCold } from "@/components/Brutal";
import { useDash } from "@/components/Dash";
import { Asks, usePet } from "@/components/Face";

// Once a day, whoever has the speaking job asks you something. The answer
// happens on the speaking page, which also tells the pet when you're done.
export function SpeakToday({ question, subjects, done }: { question: string; subjects: string[]; done: number[] }) {
  const pet = usePet();
  const { brutal } = useDash();
  const cold = useCold();
  const all = done.length === 3;
  return (
    <section className="panel speak" aria-labelledby="speakH">
      <h2 id="speakH">{cold("Speaking today")}</h2>
      <div className="panel-body">
      <Asks who={pet?.asks?.who}>{all ? (brutal ? "All three parts complete." : "You did all three parts today. I’m so proud!") : `${question}.${brutal ? "" : " Tell me!"}`}</Asks>
      <p className="sub">{all ? "New questions tomorrow." : `Part 1 is about ${listOf(subjects.map((s) => s.toLowerCase()))}.${done.length ? ` Done so far: ${listOf(done.map((p) => `Part ${p}`))}.` : ""}`}</p>
      <a className={`btn${all ? " plain" : ""}`} href="/fun/speaking-roulette.html">
        {all ? "Listen back" : done.length ? "Do the rest" : "Answer"}
      </a>
      {!brutal && (
        <p className="or-show">
          Or try the <Link href="/fan-call">fan call</Link> or the <Link href="/talk-show">talk show</Link>.
        </p>
      )}
      </div>
    </section>
  );
}
const listOf = (l: string[]) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} and ${l[l.length - 1]}`);
