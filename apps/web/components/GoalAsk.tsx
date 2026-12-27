"use client";

import { useState } from "react";
import Link from "next/link";
import { Asks, usePet } from "@/components/Face";
import { CheckForm } from "@/components/GoalBoard";
import { monthName, unanswered } from "@/lib/goals";
import { setCheck, useBoard, type SavedBoard } from "@/lib/useBoard";

// The last week of every month in 2027, one goal after another.
export function GoalAsk({ first, month }: { first: SavedBoard; month: string }) {
  const { board, change, problem } = useBoard(first);
  const [asked, setAsked] = useState(false);
  const pet = usePet();
  const goals = unanswered(board, month);
  const goal = goals[0];
  if (!goal && !asked) return null;

  return (
    <section className="panel speak" aria-labelledby="goalsH">
      <div className="panel-head">
        <h2 id="goalsH">Your 2027 goals</h2>
        <Link href="/goals">See the board</Link>
      </div>
      <div className="panel-body">
      <Asks who={pet?.asks?.who}>{goal ? `“${goal.text}”. How did it go in ${monthName(month)}?` : "Thanks for telling us! We’ll ask again next month."}</Asks>
      {problem && (
        <p className="problem" role="alert">
          That didn’t save. Check your internet and try again.
        </p>
      )}
      {goal && <CheckForm key={goal.id} title={goals.length > 1 ? `${goals.length} goals to go` : "Last one"} save={(how, note) => (setAsked(true), change(setCheck(goal.id, month, { how, note })))} />}
      </div>
    </section>
  );
}
