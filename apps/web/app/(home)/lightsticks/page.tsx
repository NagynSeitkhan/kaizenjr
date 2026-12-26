import { Lightsticks } from "@/components/Lightsticks";
import { Scene } from "@/components/Scene";
import { PLAY, readPlay } from "@/lib/play";
import { getSave } from "@/lib/saves";

export const dynamic = "force-dynamic";

export default async function LightsticksPage() {
  const first = await getSave(PLAY, readPlay);
  return (
    <>
      <Scene title="Lightstick game" sub="Everybody, hands up!" />
      <main className="wrap stack">
        <Lightsticks first={first} />
      </main>
    </>
  );
}
