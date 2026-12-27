"use client";

import { useMemo } from "react";
import { backdrop } from "@/lib/backdrop";
import type { Look } from "@/lib/look";

// Drawn here and not in the Settings page itself: as part of that page, the
// drawings are sent as long texts, and React sometimes started before they arrived.
export function LookThumb({ look }: { look: Look }) {
  const drawing = useMemo(() => ({ __html: backdrop(look, false) }), [look]);
  return (
    <span className="thumb" data-look={look}>
      <svg viewBox={look === "brutal" ? "0 0 460 300" : "150 0 460 300"} preserveAspectRatio="xMidYMax slice" aria-hidden="true" dangerouslySetInnerHTML={drawing} />
    </span>
  );
}
