import Link from "next/link";
import { MusicPage } from "@/components/Music";
import { Scene } from "@/components/Scene";
import { CHAT, readChat } from "@/lib/chat";
import { getSave } from "@/lib/saves";
import { hasSpotify } from "@/lib/spotify";

export const dynamic = "force-dynamic";

export default async function Page() {
  const [on, chat] = await Promise.all([hasSpotify(), getSave(CHAT, readChat)]);
  return (
    <>
      <Scene title="Music" sub="Your songs, their dance floor." />
      <main className="wrap stack">
        {on ? (
          <MusicPage names={chat.value.names} />
        ) : (
          <section className="panel" aria-labelledby="offH">
            <h2 id="offH">The dance floor is empty</h2>
            <p>
              Connect your Spotify once, and the squad dances to whatever you’re listening to. <Link href="/settings#spotify">Connect it in Settings</Link>.
            </p>
          </section>
        )}
      </main>
    </>
  );
}
