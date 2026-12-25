import { Mailbox } from "@/components/Mailbox";
import { Scene } from "@/components/Scene";
import { getPost } from "@/lib/mailbox";

export const dynamic = "force-dynamic";

export default async function MailPage() {
  const { found, first } = await getPost();
  return (
    <>
      <Scene title="Mailbox" sub="Letters from the squad." />
      <main className="wrap stack">
        <Mailbox found={found} first={first} />
      </main>
    </>
  );
}
