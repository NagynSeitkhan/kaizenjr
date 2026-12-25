"use client";

import { useEffect, useRef, useState, type ClipboardEvent } from "react";
import { Back } from "@/components/Back";
import { DeskStatus, openEssay } from "@/components/EssayDesk";
import { wroteEssay } from "@/components/PetFrame";
import { countWords, editPart, finish, isEmpty, LIMIT, NAME, NEEDED, remove, ringBell, runClock, secondsLeft, stopClock, type Essay, type Part } from "@/lib/essays";
import { deletePicture, pictureUrl, savePicture } from "@/lib/pictures";
import { QUESTIONS } from "@/lib/questions";
import { toast } from "@/lib/stage";

const clock = (s: number) => `${s < 0 ? "+" : ""}${Math.floor(Math.abs(s) / 60)}:${String(Math.abs(s) % 60).padStart(2, "0")}`;

// What a calm examiner would whisper at this point.
function hint(e: Essay, left: number) {
  const used = LIMIT[e.kind] - left;
  if (left <= 0) return "Time’s up. You can still finish your sentence.";
  if (!e.ends) return e.began ? "The clock is stopped." : `${LIMIT[e.kind] / 60} minutes. It starts when you say so.`;
  if (left <= 180) return "Check a/the, verbs and plurals.";
  if (e.kind === "full") return used < 20 * 60 ? "Task 1, about 20 minutes." : "Task 2, about 40 minutes.";
  if (used < (e.kind === "2" ? 300 : 120)) return "Plan first.";
  return `At least ${NEEDED[e.kind]} words.`;
}

// The computer test: the question on the left, your text on the right, a clock and a word count.
export function EssayPaper({ essay }: { essay: Essay }) {
  const [now, setNow] = useState(() => Date.now());
  const [task, setTask] = useState<Part["id"]>(essay.parts[0].id);
  const box = useRef<HTMLTextAreaElement>(null);
  const part = essay.parts.find((p) => p.id === task) ?? essay.parts[0];
  const left = secondsLeft(essay, now);
  const words = countWords(part.text);
  const needed = NEEDED[part.id];
  const over = left <= 0;

  useEffect(() => {
    setNow(Date.now());
    if (!essay.ends) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [essay.ends]);
  const rung = essay.parts.every((p) => p.bell >= 0);
  useEffect(() => {
    if (essay.ends && over && !rung) ringBell(essay.id);
  }, [essay.ends, essay.id, over, rung]);

  function start() {
    runClock(essay.id);
    box.current?.focus();
  }
  function leave() {
    if (isEmpty(essay) && !essay.parts.some((p) => p.pic)) remove(essay.id); // an empty paper isn't worth keeping
    else stopClock(essay.id);
    openEssay(null, true);
  }
  function done() {
    finish(essay.id);
    wroteEssay(essay.kind, essay.day);
    window.scrollTo(0, 0);
  }
  function paste(e: ClipboardEvent) {
    const picture = [...e.clipboardData.files].find((f) => f.type.startsWith("image/"));
    if (!picture || part.id !== "1") return;
    e.preventDefault();
    void addPicture(essay.id, picture);
  }

  return (
    <main className="paper" onPaste={paste}>
      <h1 className="sr">{NAME[essay.kind]}</h1>
      <div className="paper-bar">
        <div className="wrap">
          <Back name="Save" label="Save and close" onClick={leave} />
          <div className={`time${over ? " over" : essay.ends && left <= 300 ? " soon" : ""}`}>
            <b role="timer">{clock(left)}</b>
            <span aria-live="polite">{hint(essay, left)}</span>
          </div>
          <div className="row">
            {essay.ends ? (
              <button className="btn plain" onClick={() => stopClock(essay.id)}>
                Pause
              </button>
            ) : (
              <button className={essay.began ? "btn plain" : "btn"} onClick={start}>
                {essay.began ? "Go on" : "Start the clock"}
              </button>
            )}
            {essay.began && (
              <button className="btn" onClick={done} disabled={isEmpty(essay)}>
                Finish
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="wrap paper-body">
        <section aria-labelledby="qH">
          {essay.parts.length > 1 ? (
            <div className="tasks" role="group" aria-label="Task">
              {essay.parts.map((p) => (
                <button key={p.id} id={p.id === part.id ? "qH" : undefined} aria-pressed={p.id === part.id} onClick={() => setTask(p.id)}>
                  Task {p.id} <span>{countWords(p.text)} words</span>
                </button>
              ))}
            </div>
          ) : (
            <h2 id="qH">Task {part.id}</h2>
          )}
          <Question key={part.id} essay={essay.id} part={part} began={essay.began} />
        </section>
        <section aria-label="Your answer">
          <textarea
            ref={box}
            className="field answer"
            aria-label={`Your answer for Task ${part.id}`}
            placeholder={essay.began ? "Start writing" : "Read the question, then start the clock"}
            value={part.text}
            onChange={(e) => {
              if (!essay.began) runClock(essay.id); // writing is starting
              editPart(essay.id, part.id, { text: e.target.value });
            }}
            spellCheck={false}
            autoCorrect="off"
            autoCapitalize="off"
            autoComplete="off"
            data-gramm="false"
            maxLength={30000}
          />
          <div className="count">
            <b>{words}</b> {words === 1 ? "word" : "words"}, {words < needed ? `${needed - words} to go` : "long enough"}
            <DeskStatus />
          </div>
          <div className="bar">
            <i style={{ width: `${Math.min(100, (100 * words) / needed)}%` }} />
          </div>
        </section>
      </div>
    </main>
  );
}

async function addPicture(essay: string, file: File) {
  try {
    editPart(essay, "1", { pic: await savePicture(file) });
  } catch {
    toast("The picture didn’t save. Check your internet and try again.");
  }
}

function Question({ essay, part, began }: { essay: string; part: Part; began: boolean }) {
  const [editing, setEditing] = useState(!part.topic && !began);
  const [saving, setSaving] = useState(false);
  const task1 = part.id === "1";
  function another() {
    const others = QUESTIONS.filter((q) => q !== part.topic);
    editPart(essay, "2", { topic: others[Math.floor(Math.random() * others.length)] });
    setEditing(false);
  }
  return (
    <>
      {editing ? (
        <textarea
          className="field"
          rows={5}
          aria-label="The question"
          placeholder={task1 ? "Paste the question here. You can paste the chart too." : "Paste a question here"}
          value={part.topic}
          maxLength={2000}
          onChange={(e) => editPart(essay, part.id, { topic: e.target.value })}
        />
      ) : (
        (part.topic || !part.pic) && <p className="question">{part.topic || "No question yet."}</p>
      )}
      {part.pic && (
        <a className="chart" href={pictureUrl(part.pic)} target="_blank" rel="noreferrer">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={pictureUrl(part.pic)} alt="The chart for this task. Opens larger." />
        </a>
      )}
      <div className="question-tools">
        {(!editing || part.topic) && (
          <button className="link" onClick={() => setEditing(!editing)}>
            {editing ? "Done" : "Change the question"}
          </button>
        )}
        {!task1 && !began && (
          <button className="link" onClick={another}>
            Pick one for me
          </button>
        )}
        {task1 && (
          <label className="link">
            {saving ? "Saving..." : part.pic ? "Change the chart" : "Add the chart"}
            <input
              className="sr"
              type="file"
              accept="image/*"
              disabled={saving}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                setSaving(true);
                await addPicture(essay, file);
                setSaving(false);
              }}
            />
          </label>
        )}
        {task1 && part.pic && (
          <button
            className="link"
            onClick={() => {
              deletePicture(part.pic);
              editPart(essay, "1", { pic: "" });
            }}
          >
            Remove the chart
          </button>
        )}
      </div>
    </>
  );
}
