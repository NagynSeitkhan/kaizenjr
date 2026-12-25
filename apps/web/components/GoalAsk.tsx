"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { CheckForm } from "@/components/GoalBoard";
import { monthName, unanswered } from "@/lib/goals";
import { artStore, petStore } from "@/lib/stage";
import { setCheck, useBoard, type Saved } from "@/lib/useBoard";

// The last week of every month in 2027, one goal after another.
export function GoalAsk({ first, month }: { first: Saved; month: string }) {
  const { board, change, problem } = useBoard(first);
  const [asked, setAsked] = useState(false);
  const pet = useSyncExternalStore(petStore.subscribe, petStore.get, petStore.server);
  const art = useSyncExternalStore(artStore.subscribe, artStore.get, artStore.server);
  const src = art.find((c) => c.id === pet?.asks?.who)?.src;
  const face = pet?.asks?.face;
  const goals = unanswered(board, month);
  const goal = goals[0];
  if (!goal && !asked) return null;

  return (
    <section className="panel speak" aria-labelledby="goalsH">
      <div className="panel-head">
        <h2 id="goalsH">Your 2027 goals</h2>
        <Link href="/goals">See the board</Link>
      </div>
      <div className={`asks${src || face ? "" : " alone"}`}>
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" />
        ) : face ? (
          <svg className="asker" viewBox="-120 -248 240 262" aria-hidden="true" dangerouslySetInnerHTML={{ __html: face }} />
        ) : null}
        <p className="says">{goal ? `“${goal.text}”. How did it go in ${monthName(month)}?` : "Thanks for telling us! We’ll ask again next month."}</p>
      </div>
      {problem && (
        <p className="problem" role="alert">
          That didn’t save. Check your internet and try again.
        </p>
      )}
      {goal && <CheckForm key={goal.id} title={goals.length > 1 ? `${goals.length} goals to go` : "Last one"} save={(how, note) => (setAsked(true), change(setCheck(goal.id, month, { how, note })))} />}
    </section>
  );
}
