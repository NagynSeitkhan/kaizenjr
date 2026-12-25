"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DeadlineDateFields } from "@/components/DeadlineDateFields";
import { Menu } from "@/components/Menu";
import { act } from "@/lib/act";
import { toast } from "@/lib/stage";

const TRUNCATE_LENGTH = 220;

function linkify(text: string): React.ReactNode[] {
  const parts = text.split(/(https?:\/\/[^\s]+)/g);
  return parts.map((part, i) =>
    /^https?:\/\//.test(part) ? (
      <a key={i} href={part} target="_blank" rel="noreferrer noopener">
        {part}
      </a>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

export function NoteCard({
  id,
  category,
  content,
  dateLabel,
  pinned,
}: {
  id: string;
  category: string;
  content: string;
  dateLabel: string;
  pinned: boolean;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"view" | "edit" | "remind">("view");
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [gone, setGone] = useState(false);

  const isLong = content.length > TRUNCATE_LENGTH;
  const displayText = expanded || !isLong ? content : `${content.slice(0, TRUNCATE_LENGTH)}…`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard access can be denied by the browser (e.g. no HTTPS,
      // permissions policy) - failing silently is fine, nothing is lost.
    }
  }

  const run = (action: string) =>
    act(`/api/notes/${id}/${action}`)
      .catch(() => {
        setGone(false);
        toast("Couldn't save that. Check your internet and try again.");
      })
      .then(() => router.refresh());

  function remove() {
    setGone(true);
    const removed = run("delete");
    toast("Note moved to trash.", () => {
      setGone(false);
      void removed.then(() => run("restore")); // in this order, however quick the Undo was
    });
  }

  if (gone) return null;
  return (
    <li className="note">
      <div className="note-head">
        <span>
          <b>{category}</b>
          <span className="meta">
            {pinned && "Pinned, "}
            {dateLabel}
          </span>
        </span>
        <Menu
          about={`the note from ${dateLabel}`}
          items={[
            [pinned ? "Unpin" : "Pin to the top", () => void run("pin")],
            ["Remind me on Telegram", () => setMode("remind")],
            ["Delete", remove],
          ]}
        />
      </div>

      {mode === "edit" ? (
        <form method="POST" action={`/api/notes/${id}`}>
          <input className="field" name="category" aria-label="Category" defaultValue={category} required list="category-options" />
          <textarea className="field" name="content" aria-label="Note" defaultValue={content} required rows={6} />
          <div className="row">
            <button className="btn">Save changes</button>
            <button type="button" className="btn plain" onClick={() => setMode("view")}>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          <p className="note-text">{linkify(displayText)}</p>
          <div className="note-actions">
            {isLong && (
              <button type="button" onClick={() => setExpanded((v) => !v)}>
                {expanded ? "Show less" : "See more"}
              </button>
            )}
            <button type="button" onClick={handleCopy}>
              {copied ? "Copied!" : "Copy"}
            </button>
            <button type="button" onClick={() => setMode("edit")}>
              Edit
            </button>
          </div>
        </>
      )}

      {mode === "remind" && (
        <form method="POST" action={`/api/notes/${id}/remind`}>
          <p className="sub">Telegram reminds you about 24 hours and 2 hours before the time you pick.</p>
          <DeadlineDateFields />
          <div className="row">
            <button className="btn">Set reminder</button>
            <button type="button" className="btn plain" onClick={() => setMode("view")}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </li>
  );
}
