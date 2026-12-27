"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { DeadlineDateFields } from "@/components/DeadlineDateFields";
import { TaskDueDateToggle } from "@/components/TaskDueDateToggle";

// One box for everything. The full form is for a course, a photo or repeating.
export function AddBar({ courses }: { courses: { id: string; name: string }[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [kind, setKind] = useState<"deadline" | "task">("deadline");
  const open = () => dialog.current?.showModal();
  const buttons = (label: string) => (
    <div className="row">
      <button className="btn">{label}</button>
      <button type="button" className="btn plain" onClick={() => dialog.current?.close()}>
        Cancel
      </button>
    </div>
  );
  const urgent = (
    <label className="check">
      <input name="urgent" type="checkbox" /> Urgent: Telegram keeps reminding me until I answer
    </label>
  );

  return (
    <>
      <form
        className="quick"
        method="POST"
        action="/api/quick-add"
        onSubmit={(e) => {
          if (new FormData(e.currentTarget).get("text")?.toString().trim()) return;
          e.preventDefault();
          open();
        }}
      >
        <input className="field" name="text" aria-label="Add something" placeholder="Add anything, like: call the dentist tomorrow 5pm" autoComplete="off" />
        <button className="btn">Add</button>
      </form>
      <div className="mores">
        <button className="more" onClick={open}>
          Add with a course, photo or repeat
        </button>
        <Link className="more" href="/timer">
          Start a timer
        </Link>
      </div>

      <dialog ref={dialog} aria-labelledby="addH">
        <h2 id="addH">Add {kind === "deadline" ? "a deadline" : "a task"}</h2>
        <div className="kinds">
          {(["deadline", "task"] as const).map((k) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>
              {k === "deadline" ? "Deadline" : "Task"}
            </button>
          ))}
        </div>
        {kind === "deadline" ? (
          <form key="deadline" method="POST" action="/api/deadlines" encType="multipart/form-data">
            <label>
              What is it?
              <input className="field" name="title" required autoComplete="off" />
            </label>
            <div className="group">
              When
              <DeadlineDateFields />
            </div>
            <div className="two">
              {courses.length > 0 && (
                <label>
                  Course
                  <select className="field" name="courseId" defaultValue="">
                    <option value="">No course</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label>
                Repeats
                <select className="field" name="recurrence" defaultValue="NONE">
                  <option value="NONE">Never</option>
                  <option value="DAILY">Daily</option>
                  <option value="WEEKLY">Weekly</option>
                  <option value="MONTHLY">Monthly</option>
                </select>
              </label>
            </div>
            <label>
              Notes (optional)
              <input className="field" name="description" autoComplete="off" />
            </label>
            <label>
              Photo for the Telegram reminder (optional)
              <input name="image" type="file" accept="image/*" />
            </label>
            {urgent}
            {buttons("Add deadline")}
          </form>
        ) : (
          <form key="task" method="POST" action="/api/tasks">
            <label>
              What is it?
              <input className="field" name="title" required autoComplete="off" />
            </label>
            <label>
              Notes (optional)
              <input className="field" name="context" autoComplete="off" />
            </label>
            <div className="group">
              <TaskDueDateToggle />
            </div>
            {urgent}
            {buttons("Add task")}
          </form>
        )}
      </dialog>
    </>
  );
}
