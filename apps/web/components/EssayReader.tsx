"use client";

import { useState } from "react";
import { dayName, DeskStatus, openEssay } from "@/components/EssayDesk";
import { essayBand } from "@/components/PetFrame";
import { Scene } from "@/components/Scene";
import { asText, countWords, edit, minutesText, minutesUsed, NAME, remove, type Essay } from "@/lib/essays";
import { pictureUrl } from "@/lib/pictures";
import { toast } from "@/lib/stage";

const BANDS = Array.from({ length: 17 }, (_, i) => 9 - i / 2);

// A finished essay: read it, give it a band, and put an older one next to it.
export function EssayReader({ essay, others }: { essay: Essay; others: Essay[] }) {
  const [beside, setBeside] = useState<string | null>(null);
  const tasks = essay.parts.map((p) => p.id);
  const alike = others.filter((e) => e.parts.some((p) => tasks.includes(p.id))).sort((a, b) => (a.id < b.id ? -1 : 1));
  const other = alike.find((e) => e.id === beside);

  const saveBand = (band: number) => {
    edit(essay.id, () => ({ band }));
    essayBand(essay.id, essay.day, band, `Essay desk, ${NAME[essay.kind]}`);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(asText(essay));
      toast("Copied with the question and word count.");
    } catch {
      toast("Copying is blocked here. Select the text instead.");
    }
  };
  const bin = () => {
    const undo = remove(essay.id);
    if (essay.band) essayBand(essay.id, essay.day, 0, "");
    openEssay(null, true);
    toast("Essay deleted", () => {
      undo();
      if (essay.band) essayBand(essay.id, essay.day, essay.band, `Essay desk, ${NAME[essay.kind]}`);
    });
  };

  return (
    <>
      <Scene title={NAME[essay.kind]} sub={dayName(essay.day)} />
      <main className="wrap">
        <div className="reader-bar">
          <button className="link" onClick={() => openEssay(null)}>
            All essays
          </button>
          {alike.length > 0 && (
            <label>
              Next to
              <select className="field" value={beside ?? ""} onChange={(e) => setBeside(e.target.value || null)}>
                <option value="">nothing</option>
                {alike.map((e, i) => (
                  <option key={e.id} value={e.id}>
                    {`${dayName(e.day).split(", ")[1]}, ${NAME[e.kind]}${i === 0 && e.id < essay.id ? " (your first)" : ""}`}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        <div className={`reader${other ? " two" : ""}`}>
          {other && <Text essay={other} title={dayName(other.day)} only={tasks} />}
          <Text essay={essay} title={other ? dayName(essay.day) : undefined} />
          <aside className="panel after" aria-label="After writing">
            <label>
              Band
              <select className="field" value={essay.band || ""} onChange={(e) => saveBand(Number(e.target.value))}>
                <option value="">Not marked yet</option>
                {BANDS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Fix next time
              <textarea
                className="field"
                rows={4}
                maxLength={4000}
                placeholder="Like: shorter introduction, one example each"
                value={essay.note}
                onChange={(e) => edit(essay.id, () => ({ note: e.target.value }))}
              />
            </label>
            <div className="row">
              <button className="btn" onClick={copy}>
                Copy
              </button>
              <button className="btn plain" onClick={() => edit(essay.id, () => ({ done: 0 }))}>
                Keep writing
              </button>
              <button className="link" onClick={bin}>
                Delete
              </button>
            </div>
            <DeskStatus />
          </aside>
        </div>
      </main>
    </>
  );
}

function Text({ essay, title, only }: { essay: Essay; title?: string; only?: string[] }) {
  return (
    <article className="panel">
      {title && <h2>{title}</h2>}
      <p className="sub">
        {minutesText(minutesUsed(essay))}{essay.band ? `, band ${essay.band}` : ""}
      </p>
      {essay.parts
        .filter((p) => !only || only.includes(p.id))
        .map((p) => (
          <section key={p.id} aria-label={`Task ${p.id}`}>
            {essay.parts.length > 1 && <h3>Task {p.id}</h3>}
            {p.topic && <p className="question">{p.topic}</p>}
            {p.pic && (
              <a className="chart" href={pictureUrl(p.pic)} target="_blank" rel="noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={pictureUrl(p.pic)} alt="The chart for this task. Opens larger." />
              </a>
            )}
            <p className="essay-text">{p.text.trim() || "Nothing written."}</p>
            <p className="sub">
              {countWords(p.text)} words{p.bell >= 0 && p.bell !== countWords(p.text) ? `, ${p.bell} when the time ran out` : ""}
            </p>
          </section>
        ))}
    </article>
  );
}
