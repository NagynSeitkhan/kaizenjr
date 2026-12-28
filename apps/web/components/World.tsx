import type { ReactNode } from "react";
import { COLS, landPath, ROWS } from "@/lib/world";

// The world in squares. Whatever is on it uses the same squares, see onWorld().
export function World({ label, children }: { label: string; children?: ReactNode }) {
  return (
    <svg className="earth" viewBox={`0 0 ${COLS} ${ROWS}`} role="img" aria-label={label}>
      <path className="earth-land" d={landPath()} shapeRendering="crispEdges" />
      {children}
    </svg>
  );
}
