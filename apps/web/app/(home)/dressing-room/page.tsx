import { DressingRoom } from "@/components/DressingRoom";
import { Scene } from "@/components/Scene";

export const dynamic = "force-dynamic";

export default function DressingRoomPage() {
  return (
    <>
      <Scene title="Dressing room" sub="Everyone gets their own style." />
      <main className="wrap">
        <DressingRoom />
      </main>
    </>
  );
}
