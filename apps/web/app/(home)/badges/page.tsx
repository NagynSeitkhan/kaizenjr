import { BadgeWall } from "@/components/Badges";
import { Scene } from "@/components/Scene";
import { BADGES_KEY, readBadges } from "@/lib/badges";
import { getSave } from "@/lib/saves";

export const dynamic = "force-dynamic";

export default async function BadgesPage() {
  const { value } = await getSave(BADGES_KEY, readBadges);
  return (
    <>
      <Scene title="Secret badges" sub="You can’t look for them. Well, you can try." />
      <main className="wrap stack">
        <BadgeWall got={value.got} />
      </main>
    </>
  );
}
