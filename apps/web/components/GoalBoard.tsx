"use client";

import { useState } from "react";
import { GoalMark } from "@/components/GoalMark";
import { doneIn, HOWS, monthName, MONTHS, MOST, type Goal, type How } from "@/lib/goals";
import { setCheck, useBoard, type SavedBoard } from "@/lib/useBoard";

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const nameOf = (how?: How) => HOWS.find((h) => h.how === how)?.name;

export function GoalBoard({ first, month }: { first: SavedBoard; month: string }) {
  const { board, change, problem } = useBoard(first);
  const [text, setText] = useState("");
  const left = MOST - board.list.length;

  function add(e: React.FormEvent) {
    e.preventDefault();
    const goal: Goal = { id: newId(), text: text.trim(), checks: {} };
    if (!goal.text) return;
    setText("");
    // Adding it twice (after a conflict) or past the limit does nothing.
    change((b) => (b.list.some((g) => g.id === goal.id) || b.list.length >= MOST ? b : { ...b, list: [...b.list, goal] }));
  }

  return (
    <>
      {problem && (
        <p className="problem" role="alert">
          That didn’t save. Check your internet and try again.
        </p>
      )}
      {left > 0 && (
        <form className="panel new-goal" onSubmit={add}>
          <label htmlFor="goal">
            <h2>{board.list.length ? "Add another goal" : "What do you want from 2027?"}</h2>
          </label>
          <p className="sub">
            {board.list.length ? `Room for ${left} more.` : "Pick 3 to 5. At the end of every month you’ll be asked how each one is going."}
          </p>
          <div className="new-note-end">
            <input id="goal" className="field" value={text} onChange={(e) => setText(e.target.value)} maxLength={140} placeholder="Like: read 12 books" autoComplete="off" />
            <button className="btn" disabled={!text.trim()}>
              Add
            </button>
          </div>
        </form>
      )}
      {board.list.map((g) => (
        <GoalCard key={g.id} goal={g} month={month} change={change} />
      ))}
      {board.list.length > 0 && (
        <ul className="legend" aria-label="What the marks mean">
          {HOWS.map(({ how, name }) => (
            <li key={how}>
              <GoalMark how={how} /> {name}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function GoalCard({ goal, month, change }: { goal: Goal; month: string; change: ReturnType<typeof useBoard>["change"] }) {
  const [open, setOpen] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [sure, setSure] = useState(false);
  const done = doneIn(goal);
  const notes = MONTHS.filter((m) => goal.checks[m]?.note).reverse();

  return (
    <section className="panel goal" data-done={done ? "" : undefined} aria-labelledby={`g${goal.id}`}>
      <div className="panel-head">
        <h2 id={`g${goal.id}`}>{goal.text}</h2>
        <button className="link" onClick={() => (setEditing(!editing), setSure(false))} aria-expanded={editing}>
          {editing ? "Close" : "Edit"}
        </button>
      </div>
      {done && <p className="sub">Done in {monthName(done)}!</p>}
      {editing && (
        <form
          className="edit-goal"
          onSubmit={(e) => {
            e.preventDefault();
            const text = String(new FormData(e.currentTarget).get("text")).trim();
            if (text && text !== goal.text) change((b) => ({ ...b, list: b.list.map((g) => (g.id === goal.id ? { ...g, text } : g)) }));
            setEditing(false);
          }}
        >
          <input className="field" name="text" defaultValue={goal.text} maxLength={140} aria-label="Goal" autoFocus />
          <div className="row">
            <button className="btn">Save</button>
            <button type="button" className="btn plain" onClick={() => (sure ? change((b) => ({ ...b, list: b.list.filter((g) => g.id !== goal.id) })) : setSure(true))}>
              {sure ? "Really delete it and its notes?" : "Delete"}
            </button>
          </div>
        </form>
      )}
      <ol className="year">
        {MONTHS.map((m) => {
          const how = goal.checks[m]?.how ?? null;
          return (
            <li key={m}>
              <button disabled={m > month} aria-pressed={open === m} aria-label={`${monthName(m)}: ${nameOf(how ?? undefined) ?? (m > month ? "not yet" : "no answer")}`} onClick={() => setOpen(open === m ? null : m)}>
                <GoalMark how={how} />
                <span>{monthName(m, "short")}</span>
              </button>
            </li>
          );
        })}
      </ol>
      {open && (
        <CheckForm
          key={open}
          title={`How was ${monthName(open)}?`}
          check={goal.checks[open]}
          save={(how, note) => (change(setCheck(goal.id, open, { how, note })), setOpen(null))}
          clear={goal.checks[open] && (() => (change(setCheck(goal.id, open, null)), setOpen(null)))}
        />
      )}
      {notes.length > 0 && (
        <dl className="goal-notes">
          {notes.map((m) => (
            <div key={m}>
              <dt>{monthName(m)}</dt>
              <dd>{goal.checks[m].note}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

// How it's going and a few words. Also what the squad uses on the front page.
export function CheckForm({ title, check, save, clear }: { title: string; check?: { how: How; note: string }; save: (how: How, note: string) => void; clear?: () => void }) {
  const [how, setHow] = useState<How | null>(check?.how ?? null);
  const [note, setNote] = useState(check?.note ?? "");
  return (
    <form
      className="check-goal"
      onSubmit={(e) => {
        e.preventDefault();
        if (how) save(how, note.trim());
      }}
    >
      <fieldset>
        <legend>{title}</legend>
        <div className="hows">
          {HOWS.map((h) => (
            <button key={h.how} type="button" aria-pressed={how === h.how} onClick={() => setHow(h.how)}>
              <GoalMark how={h.how} />
              {h.name}
            </button>
          ))}
        </div>
      </fieldset>
      <input className="field" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} aria-label="A few words about it" placeholder="A few words, if you want" autoComplete="off" />
      <div className="row">
        <button className="btn" disabled={!how}>
          Save
        </button>
        {clear && (
          <button type="button" className="btn plain" onClick={clear}>
            Clear this month
          </button>
        )}
      </div>
    </form>
  );
}
