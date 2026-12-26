import { Fancam } from "@/components/Fancam";
import { Scene } from "@/components/Scene";
import { CHAT, readChat } from "@/lib/chat";
import { getSave } from "@/lib/saves";

export const dynamic = "force-dynamic";

export default async function FancamPage() {
  const chat = await getSave(CHAT, readChat);
  return (
    <>
      <Scene title="Fancam mode" sub="Full focus on one of them." />
      <main className="wrap stack">
        <Fancam names={chat.value.names} />
      </main>
    </>
  );
}
