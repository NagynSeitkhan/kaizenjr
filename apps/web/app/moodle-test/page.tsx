"use client";

import { useEffect, useState } from "react";
import { cardStyle, pageTitleStyle } from "@/lib/ui";

const PLACES = [
  ["us", "USA"],
  ["fra", "Germany"],
  ["dxb", "Dubai"],
  ["bom", "India"],
] as const;

type Answer = { ok: boolean; result: string; seconds?: number; region?: string };

export default function MoodleTestPage() {
  const [answers, setAnswers] = useState<Record<string, Answer>>({});

  useEffect(() => {
    for (const [id] of PLACES) {
      fetch(`/api/moodle-test/${id}`, { cache: "no-store" })
        .then((r) => r.json())
        .catch(() => ({ ok: false, result: "the test itself failed" }))
        .then((a: Answer) => setAnswers((old) => ({ ...old, [id]: a })));
    }
  }, []);

  const done = Object.keys(answers).length === PLACES.length;
  const works = Object.values(answers).some((a) => a.ok);

  return (
    <main style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <h1 style={pageTitleStyle}>Can your dashboard reach Moodle?</h1>
      <p style={{ margin: 0, fontSize: 18 }} role="status">
        {works ? "✅ Yes, it can!" : done ? "❌ No, not from any of these places." : "Checking, about 15 seconds..."}
      </p>
      {PLACES.map(([id, name]) => {
        const a = answers[id];
        return (
          <div key={id} style={{ ...cardStyle, display: "flex", justifyContent: "space-between", gap: 12 }}>
            <strong>{name}</strong>
            <span style={{ color: a?.ok ? "#7ee2a8" : "#8b93a7" }}>
              {a ? `${a.ok ? "✅" : "❌"} ${a.result}${a.seconds === undefined ? "" : `, ${a.seconds} s`} (${a.region ?? "?"})` : "..."}
            </span>
          </div>
        );
      })}
    </main>
  );
}
