import { GlowBook } from "@/components/GlowUp";
import { Scene } from "@/components/Scene";
import { GLOW, readGlow } from "@/lib/glow";
import { getSave } from "@/lib/saves";

export const dynamic = "force-dynamic";

export default async function GlowPage() {
  return (
    <>
      <Scene title="Sentence glow-up" sub="One boring sentence a day." />
      <main className="wrap stack">
        <GlowBook first={await getSave(GLOW, readGlow)} />
      </main>
    </>
  );
}
