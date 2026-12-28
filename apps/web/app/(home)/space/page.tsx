import { Suspense } from "react";
import { Scene } from "@/components/Scene";
import { PhotoPanel, SpacePage } from "@/components/Space";
import { CHAT, readChat } from "@/lib/chat";
import { getSave } from "@/lib/saves";
import { getPhoto } from "@/lib/spaceNews";

export const dynamic = "force-dynamic";

// The photo can take a moment, so the rest of the page doesn't wait for it.
async function Photo() {
  const [photo, chat] = await Promise.all([getPhoto(), getSave(CHAT, readChat)]);
  return <PhotoPanel photo={photo} names={chat.value.names} />;
}

export default function Page() {
  return (
    <>
      <Scene title="Space" sub="Look up, it’s free." />
      <Suspense>
        <main className="wrap stack">
          <SpacePage />
          <Suspense
            fallback={
              <section className="panel" aria-label="Photo">
                <p className="sub">Asking NASA…</p>
              </section>
            }
          >
            <Photo />
          </Suspense>
        </main>
      </Suspense>
    </>
  );
}
