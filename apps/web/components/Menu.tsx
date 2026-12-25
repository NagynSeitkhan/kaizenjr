"use client";

import { useEffect, useRef } from "react";

// The ••• menu. Closes when you pick something, click elsewhere or press Escape.
export function Menu({ about, items }: { about: string; items: [label: string, run: () => void][] }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const click = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) ref.current.open = false;
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !ref.current?.open) return;
      ref.current.open = false;
      ref.current.querySelector("summary")?.focus();
    };
    document.addEventListener("click", click);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("click", click);
      document.removeEventListener("keydown", key);
    };
  }, []);
  return (
    <details ref={ref} className="dots">
      <summary aria-label={`More for ${about}`}>•••</summary>
      <div className="menu">
        {items.map(([label, run]) => (
          <button
            key={label}
            type="button"
            onClick={() => {
              if (ref.current) ref.current.open = false;
              run();
            }}
          >
            {label}
          </button>
        ))}
      </div>
    </details>
  );
}
