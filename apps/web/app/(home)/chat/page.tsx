import { ChatRoom } from "@/components/ChatRoom";
import { ReportsPage } from "@/components/Reports";
import { Scene } from "@/components/Scene";
import { getChatter } from "@/lib/chatter";
import { getLook } from "@/lib/look";

export const dynamic = "force-dynamic";

export default async function ChatPage() {
  const [{ facts, first }, { look }] = await Promise.all([getChatter(), getLook()]);
  return (
    <>
      <Scene title="Squad chat" sub="They saw everything." />
      <main className="wrap">
        {look === "brutal" ? <ReportsPage facts={facts} /> : <ChatRoom facts={facts} first={first} />}
      </main>
    </>
  );
}
