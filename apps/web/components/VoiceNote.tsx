"use client";

import { useEffect, useRef, useState } from "react";
import { loadSounds } from "@/lib/sound";
import { barsOf } from "@/lib/voice";

let stopLast: (() => void) | null = null; // only one talks at a time

// Mumbling with the text under it. It only plays when you press it.
export function VoiceNote({ text, who, name }: { text: string; who: number; name: string }) {
  const [long, setLong] = useState(0); // seconds, while it plays
  const timer = useRef(0);
  const stop = () => {
    clearTimeout(timer.current);
    window.PetSound?.hushVoice?.();
    setLong(0);
    stopLast = null;
  };
  useEffect(() => {
    void loadSounds();
    return () => {
      if (timer.current && stopLast) stopLast();
    };
  }, []);
  const press = async () => {
    if (long) return stop();
    stopLast?.();
    const secs = (await (await loadSounds())?.say?.(text, who)) || 0;
    if (!secs) return;
    setLong(secs);
    stopLast = stop;
    timer.current = window.setTimeout(() => {
      setLong(0);
      stopLast = null;
    }, secs * 1000);
  };
  const bars = barsOf(text);
  return (
    <span className="voice-note" data-on={long ? "" : undefined}>
      <button onClick={() => void press()} aria-label={long ? "Stop the voice message" : `Play the voice message from ${name}`}>
        <svg viewBox="0 0 10 10" aria-hidden="true">
          <path d={long ? "M1 1h3v8h-3zM6 1h3v8h-3z" : "M2 0L10 5L2 10Z"} />
        </svg>
      </button>
      <span className="voice-bars" aria-hidden="true">
        {bars.map((h, i) => (
          <i key={i} style={{ height: `${Math.round(h * 100)}%`, animationDelay: long ? `${((i / bars.length) * long).toFixed(2)}s` : undefined }} />
        ))}
      </span>
    </span>
  );
}
