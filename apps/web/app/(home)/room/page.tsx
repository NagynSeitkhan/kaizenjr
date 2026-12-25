import { PixelRoom } from "@/components/PixelRoom";
import { Scene } from "@/components/Scene";
import { getPost, gifts } from "@/lib/mailbox";
import { readRoom, ROOM } from "@/lib/room";
import { getSave } from "@/lib/saves";

export const dynamic = "force-dynamic";

export default async function RoomPage() {
  const [post, first] = await Promise.all([getPost(), getSave(ROOM, readRoom)]);
  return (
    <>
      <Scene title="Pixel room" sub="Full days turn into furniture." />
      <main className="wrap stack">
        <PixelRoom first={first} fullDays={post.fullDays} gifts={gifts(post)} />
      </main>
    </>
  );
}
