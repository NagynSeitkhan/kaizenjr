import { Cover } from "@/components/Brutal";
import { PhoneTimePage } from "@/components/PhoneTime";
import { Scene } from "@/components/Scene";
import { APPS, readApps } from "@/lib/apps";
import { CHAT, readChat } from "@/lib/chat";
import { getSave } from "@/lib/saves";

export const dynamic = "force-dynamic";

export default async function Page() {
  const [first, chat] = await Promise.all([getSave(APPS, readApps), getSave(CHAT, readChat)]);
  return (
    <>
      <Scene title="Phone time" sub="Sunny counts. Violet judges." />
      <main className="wrap stack">
        <Cover what="Phone time is covered.">
          <PhoneTimePage first={first} names={chat.value.names} />
        </Cover>
      </main>
    </>
  );
}
