import { GoalBoard } from "@/components/GoalBoard";
import { Scene } from "@/components/Scene";
import { getBoard } from "@/lib/board";
import { dayKey } from "@/lib/items";

export const dynamic = "force-dynamic";

export default async function GoalsPage() {
  return (
    <>
      <Scene title="2027" sub="A few goals, and how they’re going." />
      <main className="wrap stack">
        <GoalBoard first={await getBoard()} month={dayKey(new Date()).slice(0, 7)} />
      </main>
    </>
  );
}
