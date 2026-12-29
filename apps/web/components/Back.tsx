"use client";

import Link from "next/link";
import { useCold } from "@/components/Brutal";

// The pixel button in the top left corner. The games in public/fun have the
// same one as a picture (public/fun/back.svg).
const ARROW = ["0001000", "0011000", "0111111", "1111111", "0111111", "0011000", "0001000"];

const FUN = { href: "/fun", name: "Fun" };
const PARENTS: Record<string, { href: string; name: string }> = {
  "/numbers": FUN,
  "/goals": FUN,
  "/essays": FUN,
  "/shelf": FUN,
  "/words": FUN,
  "/room": FUN,
  "/chat": { href: "/", name: "Today" },
  "/dressing-room": FUN,
  "/timer": FUN,
  "/glow-up": FUN,
  "/kazakh": FUN,
  "/graveyard": FUN,
  "/won": FUN,
  "/puzzle": FUN,
  "/jar": FUN,
  "/owes": FUN,
  "/wants": FUN,
  "/wheel": FUN,
  "/awards": FUN,
  "/talk-show": FUN,
  "/fan-call": FUN,
  "/walk": FUN,
  "/money": FUN,
  "/phone-time": FUN,
  "/wrapped": FUN,
  "/music": FUN,
  "/fancam": FUN,
  "/patch-notes": FUN,
  "/qc": FUN,
  "/twins": FUN,
  "/space": FUN,
  "/news": FUN,
  "/quakes": FUN,
  "/year": FUN,
  "/badges": FUN,
  "/photobooth": FUN,
  "/cookies": { href: "/", name: "Today" },
  "/claw": FUN,
  "/karaoke": FUN,
  "/lightsticks": FUN,
  "/trash": { href: "/settings", name: "Settings" },
};
export const parentOf = (path: string) => PARENTS[path] ?? { href: "/", name: "Today" };

type Props = { name: string; label?: string } & ({ href: string } | { onClick: () => void });

export function Back({ name, label = `Back to ${name}`, ...to }: Props) {
  const cold = useCold();
  const inside = (
    <>
      <svg viewBox="0 0 7 7" shapeRendering="crispEdges" aria-hidden="true">
        {ARROW.flatMap((row, y) => [...row].map((on, x) => on === "1" && <rect key={`${x}${y}`} x={x} y={y} width="1" height="1" />))}
      </svg>
      {cold(name)}
    </>
  );
  return "href" in to ? (
    <Link className="back" href={to.href} aria-label={label}>
      {inside}
    </Link>
  ) : (
    <button type="button" className="back" onClick={to.onClick} aria-label={label}>
      {inside}
    </button>
  );
}
