import { PixelRoom } from "@/components/PixelRoom";
import { Scene } from "@/components/Scene";
import { CHAT, readChat } from "@/lib/chat";
import { getPost, gifts } from "@/lib/mailbox";
import { PLAY, readPlay } from "@/lib/play";
import { readRoom, ROOM } from "@/lib/room";
import { getSave } from "@/lib/saves";
import { getPhoto } from "@/lib/spaceNews";

export const dynamic = "force-dynamic";

export default async function RoomPage() {
  const [post, first, play, photo, chat] = await Promise.all([getPost(), getSave(ROOM, readRoom), getSave(PLAY, readPlay), getPhoto(), getSave(CHAT, readChat)]);
  return (
    <>
      <Scene title="Pixel room" sub="Full days turn into furniture." />
      <main className="wrap stack">
        <PixelRoom first={first} fullDays={post.fullDays} gifts={[...gifts(post), ...play.value.plush.map((p) => p.id)]} photo={photo?.poster ?? null} names={chat.value.names} />
      </main>
    </>
  );
}
