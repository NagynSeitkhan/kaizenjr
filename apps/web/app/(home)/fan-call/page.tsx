import { FanCall } from "@/components/FanCall";
import { Scene } from "@/components/Scene";
import { CHAT, readChat } from "@/lib/chat";
import { CALL, readCalls } from "@/lib/fancall";
import { getSave } from "@/lib/saves";

export const dynamic = "force-dynamic";

export default async function FanCallPage() {
  const [first, chat] = await Promise.all([getSave(CALL, readCalls), getSave(CHAT, readChat)]);
  return (
    <>
      <Scene title="Fan call" sub="Speaking Part 1, 30 seconds each." />
      <main className="wrap stack">
        <FanCall first={first} names={chat.value.names} />
      </main>
    </>
  );
}
