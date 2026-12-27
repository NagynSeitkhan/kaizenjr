import { Scene } from "@/components/Scene";
import { WalkPage } from "@/components/Walk";
import { CHAT, readChat } from "@/lib/chat";
import { getPhone } from "@/lib/phone";
import { getSave } from "@/lib/saves";
import { readWalk, STEPS } from "@/lib/walk";

export const dynamic = "force-dynamic";

export default async function Page() {
  const [first, chat, phone] = await Promise.all([getSave(STEPS, readWalk), getSave(CHAT, readChat), getPhone()]);
  return (
    <>
      <Scene title="Walk to Seoul" sub="You walk, they come along." />
      <main className="wrap stack">
        <WalkPage first={first} names={chat.value.names} phone={!!phone.steps} />
      </main>
    </>
  );
}
