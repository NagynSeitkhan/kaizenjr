import { Scene } from "@/components/Scene";
import { TimerPage } from "@/components/Timers";

export default function Page() {
  return (
    <>
      <Scene title="Timer" sub="Waiting is easier with six people." />
      <main className="wrap stack">
        <TimerPage />
      </main>
    </>
  );
}
