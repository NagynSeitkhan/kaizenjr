import { Suspense } from "react";
import { PuzzlePage } from "@/components/Puzzle";
import { Scene } from "@/components/Scene";
import { CHAT, readChat } from "@/lib/chat";
import { PUZZLE, readPuzzle } from "@/lib/puzzle";
import { getSave } from "@/lib/saves";

export const dynamic = "force-dynamic";

export default async function Page() {
  const [first, chat] = await Promise.all([getSave(PUZZLE, readPuzzle), getSave(CHAT, readChat)]);
  return (
    <>
      <Scene title="Daily puzzle" sub="The squad plays too. Sunny hates losing." />
      <Suspense>
        <main className="wrap stack">
          <PuzzlePage first={first} names={chat.value.names} />
        </main>
      </Suspense>
    </>
  );
}
