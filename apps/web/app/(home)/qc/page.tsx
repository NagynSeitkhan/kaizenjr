import { Suspense } from "react";
import { Cover } from "@/components/Brutal";
import { QcPage } from "@/components/Qc";
import { Scene } from "@/components/Scene";
import { CHAT, readChat } from "@/lib/chat";
import { getSave } from "@/lib/saves";
import { getLine } from "@/lib/qcLine";
import { QC, readQc } from "@/lib/qc";

export const dynamic = "force-dynamic";

export default async function Page() {
  const [line, first, chat] = await Promise.all([getLine(new Date()), getSave(QC, readQc), getSave(CHAT, readChat)]);
  return (
    <>
      <Scene title="QC department" sub="Bun got a clipboard." />
      <Suspense>
      <main className="wrap stack">
        <Cover what="The inspection is covered.">
          <QcPage line={line} first={first} names={chat.value.names} />
        </Cover>
      </main>
      </Suspense>
    </>
  );
}
