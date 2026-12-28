import { Suspense } from "react";
import { KazakhBook } from "@/components/Kazakh";
import { Scene } from "@/components/Scene";
import { CHAT, readChat } from "@/lib/chat";
import { KAZAKH, readKazakh } from "@/lib/kazakh";
import { getSave } from "@/lib/saves";

export const dynamic = "force-dynamic";

export default async function KazakhPage() {
  const [first, chat] = await Promise.all([getSave(KAZAKH, readKazakh), getSave(CHAT, readChat)]);
  return (
    <>
      <Scene title="Kazakh words" sub="Every word has a Korean twin." />
      <Suspense>
        <main className="wrap stack">
          <KazakhBook first={first} names={chat.value.names} />
        </main>
      </Suspense>
    </>
  );
}
