"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { artStore, petStore } from "@/lib/stage";

export const usePet = () => useSyncExternalStore(petStore.subscribe, petStore.get, petStore.server);
export const useArt = () => useSyncExternalStore(artStore.subscribe, artStore.get, artStore.server);

// One member of the squad or of your own picture. Nobody when the pet is alone.
export function useFace(who: string | undefined): ReactNode {
  const pet = usePet();
  const src = useArt().find((c) => c.id === who)?.src;
  const face = who ? pet?.faces[who] : undefined;
  // eslint-disable-next-line @next/next/no-img-element
  if (src) return <img src={src} alt="" />;
  if (face) return <svg className="asker" viewBox="-120 -248 240 262" aria-hidden="true" dangerouslySetInnerHTML={{ __html: face }} />;
  return null;
}

// Someone says something in a bubble.
export function Asks({ who, children }: { who: string | undefined; children: ReactNode }) {
  const face = useFace(who);
  return (
    <div className={`asks${face ? "" : " alone"}`}>
      {face}
      <p className="says">{children}</p>
    </div>
  );
}
