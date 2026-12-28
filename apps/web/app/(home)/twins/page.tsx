import { Suspense } from "react";
import { Cover } from "@/components/Brutal";
import { Scene } from "@/components/Scene";
import { TwinsPage } from "@/components/Twins";
import { CHAT, readChat } from "@/lib/chat";
import { dayKey } from "@/lib/items";
import { getSave } from "@/lib/saves";
import { getDays } from "@/lib/twinDays";

export const dynamic = "force-dynamic";

export default async function Page() {
  const now = new Date();
  const [days, chat] = await Promise.all([getDays(now), getSave(CHAT, readChat)]);
  return (
    <>
      <Scene title="Twin days" sub="Haven’t we been here before?" />
      <Suspense>
        <main className="wrap stack">
          <Cover what="The comparison is covered.">
            <TwinsPage days={days} today={dayKey(now)} names={chat.value.names} />
          </Cover>
        </main>
      </Suspense>
    </>
  );
}
