import { Scene } from "@/components/Scene";
import { TalkShow } from "@/components/TalkShow";
import { CHAT, readChat } from "@/lib/chat";
import { getSave } from "@/lib/saves";
import { readShow, SHOW } from "@/lib/talkshow";

export const dynamic = "force-dynamic";

export default async function TalkShowPage() {
  const [first, chat] = await Promise.all([getSave(SHOW, readShow), getSave(CHAT, readChat)]);
  return (
    <>
      <Scene title="Squad talk show" sub="Speaking Part 3, but with six hosts." />
      <main className="wrap stack">
        <TalkShow first={first} names={chat.value.names} />
      </main>
    </>
  );
}
