import { Suspense } from "react";
import { Scene } from "@/components/Scene";
import { WheelPage } from "@/components/Wheel";
import { CHAT, readChat } from "@/lib/chat";
import { getSave } from "@/lib/saves";

export const dynamic = "force-dynamic";

export default async function Page() {
  const chat = await getSave(CHAT, readChat);
  return (
    <>
      <Scene title="Decision wheel" sub="Six opinions, one winner." />
      <Suspense>
        <main className="wrap stack">
          <WheelPage names={chat.value.names} />
        </main>
      </Suspense>
    </>
  );
}
