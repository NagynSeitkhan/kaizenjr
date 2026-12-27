"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Asks, memberOf, useMembers } from "@/components/Face";

// A story to tap through, for everything that's Wrapped.
export type Slide = [small: string, big: ReactNode, line: string, who: number];
const PAINT = ["#ff4f9e", "#7a52d1", "#ffd45c", "#2f86dc", "#ff9a4d", "#2f8f57", "#22124d"];
const REPLIES = ["ok.", "WOW!!!", "Iconic.", "so proud of you", "noted", "yum"];

export function Story({ label, slides, close }: { label: string; slides: Slide[]; close: () => void }) {
  const [n, setN] = useState(0);
  const members = useMembers();
  const box = useRef<HTMLElement>(null);
  useEffect(() => box.current?.focus(), []);
  const [small, big, line, who] = slides[n];
  const color = PAINT[n % PAINT.length];
  return (
    <section
      ref={box}
      tabIndex={-1}
      className="money-story"
      aria-label={label}
      style={{ background: color, color: ["#ffd45c", "#ff9a4d", "#ff4f9e"].includes(color) ? "#22124d" : "#fff" }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") setN(Math.min(slides.length - 1, n + 1));
        if (e.key === "ArrowLeft") setN(Math.max(0, n - 1));
        if (e.key === "Escape") close();
      }}
    >
      <ol className="story-bar" aria-hidden="true">
        {slides.map((_, i) => (
          <li key={i} data-on={i <= n || undefined} />
        ))}
      </ol>
      <div className="story-in" key={n} aria-live="polite">
        <h2>{small}</h2>
        <p className="story-big">{big}</p>
        <p className="story-line">{line}</p>
      </div>
      <div className="story-who">
        <Asks who={memberOf(members, who)?.who}>{REPLIES[who]}</Asks>
      </div>
      <div className="row">
        {n > 0 && (
          <button className="story-btn" onClick={() => setN(n - 1)}>
            Back
          </button>
        )}
        <button className="story-btn" onClick={() => (n + 1 < slides.length ? setN(n + 1) : close())}>
          {n + 1 < slides.length ? "Next" : "Done"}
        </button>
        {n + 1 < slides.length && (
          <button className="story-link" onClick={close}>
            Close
          </button>
        )}
      </div>
    </section>
  );
}
