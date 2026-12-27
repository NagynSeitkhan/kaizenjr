"use client";

import { useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { useDash } from "@/components/Dash";
import { biasOf, COLORS } from "@/lib/chat";
import { artStore, petStore } from "@/lib/stage";

export const usePet = () => useSyncExternalStore(petStore.subscribe, petStore.get, petStore.server);
export const useArt = () => useSyncExternalStore(artStore.subscribe, artStore.get, artStore.server);

// One member of the squad or of your own picture. Nobody when the pet is alone.
export function useFace(who: string | undefined): ReactNode {
  const pet = usePet();
  const { brutal } = useDash();
  const src = useArt().find((c) => c.id === who)?.src;
  const face = who ? pet?.faces[who] : undefined;
  if (brutal) return null;
  // eslint-disable-next-line @next/next/no-img-element
  if (src) return <img src={src} alt="" />;
  if (face) return <svg className="asker" viewBox="-120 -248 240 262" aria-hidden="true" dangerouslySetInnerHTML={{ __html: face }} />;
  return null;
}

// Everyone in the squad, and their number for the group chat. A pet alone is number 0.
export interface Member {
  n: number;
  who: string;
}
export function useMembers(): Member[] {
  const pet = usePet();
  const art = useArt();
  if (!pet) return [];
  if (pet.kind === "custom") return art.map((c, n) => ({ n, who: c.id, off: c.off })).filter((m) => !m.off);
  return pet.kind === "squad" ? pet.crew.map((who) => ({ n: Number(who.slice(1)), who })).sort((a, b) => a.n - b.n) : [{ n: 0, who: "pet" }];
}
export const memberOf = (all: Member[], n: number) => all.find((m) => m.n === n) ?? all[n % (all.length || 1)];
// Another one every day.
export function useBias(): Member | undefined {
  const { day } = useDash();
  return biasOf(useMembers(), day);
}

// A small square picture of someone.
export function Avatar({ member }: { member: Member | undefined }) {
  const face = useFace(member?.who);
  if (!member) return <span className="avatar none" />;
  return (
    <span className="avatar" style={{ "--her": COLORS[member.n % COLORS.length] } as CSSProperties}>
      {face}
    </span>
  );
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
