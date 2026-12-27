import { BadgeCheck } from "@/components/Badges";
import { PatchNotes } from "@/components/PatchNotes";
import { Scene } from "@/components/Scene";
import { getPatches } from "@/lib/releases";

export const dynamic = "force-dynamic";

export default async function PatchNotesPage() {
  const { list, failed } = await getPatches();
  return (
    <>
      <Scene title="Patch notes" sub="Everything we changed, and who to blame." />
      <main className="wrap stack">
        <BadgeCheck did="notes" wait={4000} />
        <PatchNotes list={list} failed={failed} />
      </main>
    </>
  );
}
