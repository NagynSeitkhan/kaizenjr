import { Suspense } from "react";
import { QuakesPage } from "@/components/Quakes";
import { Scene } from "@/components/Scene";
import { CHAT, readChat } from "@/lib/chat";
import { getSave } from "@/lib/saves";

export const dynamic = "force-dynamic";

export default async function Page() {
  const chat = await getSave(CHAT, readChat);
  return (
    <>
      <Scene title="Earthquake desk" sub="Very serious news." />
      <Suspense>
        <main className="wrap stack">
          <QuakesPage names={chat.value.names} />
        </main>
      </Suspense>
    </>
  );
}
