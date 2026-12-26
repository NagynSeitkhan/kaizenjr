"use client";

import { useEffect } from "react";
import { confetti } from "@/lib/backdrop";

// Little sparkles that fall off the mouse in the Y2K look.
export function Sparkles() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let last = { x: 0, y: 0 };
    let n = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || Math.hypot(e.clientX - last.x, e.clientY - last.y) < 46) return;
      last = { x: e.clientX, y: e.clientY };
      const size = 9 + Math.random() * 9;
      const bit = Object.assign(document.createElement("div"), { className: "bit", innerHTML: `<svg width="${size}" height="${size}" viewBox="0 0 22 22">${confetti("y2k", 1 + (n++ % 2))}</svg>` });
      bit.style.left = `${e.clientX + 8}px`;
      bit.style.top = `${e.clientY + 12}px`;
      document.querySelector(".dash")?.append(bit);
      bit.animate([{ transform: "scale(1)" }, { transform: `translate(${Math.random() * 24 - 12}px, 34px) rotate(90deg) scale(0)` }], { duration: 650, easing: "ease-in" }).onfinish = () => bit.remove();
    };
    addEventListener("pointermove", move, { passive: true });
    return () => removeEventListener("pointermove", move);
  }, []);
  return null;
}
