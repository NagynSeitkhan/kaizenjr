import { Suspense } from "react";
import { AwardsPage } from "@/components/Awards";
import { Scene } from "@/components/Scene";
import { AWARDS, readAwards, seasonOf } from "@/lib/awards";
import { CHAT, readChat } from "@/lib/chat";
import { dayKey } from "@/lib/items";
import { getSave } from "@/lib/saves";
import { getAwardFacts } from "@/lib/wrapped";

export const dynamic = "force-dynamic";

export default async function Page() {
  const [first, chat, facts] = await Promise.all([getSave(AWARDS, readAwards), getSave(CHAT, readChat), getAwardFacts(seasonOf(dayKey(new Date())))]);
  return (
    <>
      <Scene title="Squad Awards" sub="Please hold your applause. Sunny can’t." />
      <Suspense>
        <main className="wrap stack">
          <AwardsPage first={first} facts={facts} names={chat.value.names} />
        </main>
      </Suspense>
    </>
  );
}
