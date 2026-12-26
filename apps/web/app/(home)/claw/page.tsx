import { ClawMachine } from "@/components/ClawMachine";
import { Scene } from "@/components/Scene";
import { getChatter } from "@/lib/chatter";
import { getPost } from "@/lib/mailbox";
import { PLAY, readPlay } from "@/lib/play";
import { getSave } from "@/lib/saves";

export const dynamic = "force-dynamic";

export default async function ClawPage() {
  const [post, { missions, facts }, first] = await Promise.all([getPost(), getChatter(), getSave(PLAY, readPlay)]);
  return (
    <>
      <Scene title="Claw machine" sub="One more try. Just one more." />
      <main className="wrap stack">
        <ClawMachine first={first} earned={post.fullDays + missions} today={facts.today} />
      </main>
    </>
  );
}
