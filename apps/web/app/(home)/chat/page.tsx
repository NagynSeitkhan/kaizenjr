import { ChatRoom } from "@/components/ChatRoom";
import { Scene } from "@/components/Scene";
import { getChatter } from "@/lib/chatter";

export const dynamic = "force-dynamic";

export default async function ChatPage() {
  const { facts, first } = await getChatter();
  return (
    <>
      <Scene title="Squad chat" sub="They saw everything." />
      <main className="wrap">
        <ChatRoom facts={facts} first={first} />
      </main>
    </>
  );
}
