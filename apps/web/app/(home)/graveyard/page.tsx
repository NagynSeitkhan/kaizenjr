import { Suspense } from "react";
import { Cover } from "@/components/Brutal";
import { GraveyardPage } from "@/components/Graveyard";
import { Scene } from "@/components/Scene";
import { getSave } from "@/lib/saves";
import { readShots, SHOTS } from "@/lib/shots";

export const dynamic = "force-dynamic";

export default async function Page() {
  const first = await getSave(SHOTS, readShots);
  return (
    <>
      <Scene title="Screenshot graveyard" sub="They were going to be useful." />
      <Suspense>
        <main className="wrap stack">
          <Cover what="The graveyard is covered.">
            <GraveyardPage first={first} />
          </Cover>
        </main>
      </Suspense>
    </>
  );
}
