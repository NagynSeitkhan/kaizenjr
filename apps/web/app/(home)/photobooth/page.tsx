import { Photobooth } from "@/components/Photobooth";
import { Scene } from "@/components/Scene";
import { CHAT, readChat } from "@/lib/chat";
import { getSave } from "@/lib/saves";

export const dynamic = "force-dynamic";

export default async function PhotoboothPage() {
  const chat = await getSave(CHAT, readChat);
  return (
    <>
      <Scene title="Photobooth" sub="Four pictures. No second chances. Okay, some." />
      <main className="wrap stack">
        <Photobooth names={chat.value.names} />
      </main>
    </>
  );
}
