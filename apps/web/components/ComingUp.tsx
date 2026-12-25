"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { feed, toast } from "@/lib/stage";

export interface Item {
  id: string;
  type: "deadlines" | "tasks"; // also the address of its actions, /api/deadlines/<id>/...
  title: string;
  about: string;
  note: string | null;
  color: string | null; // the course's own color
  dot: "a" | "b" | "c";
  done: boolean;
  dated: boolean;
  urgent: boolean;
  notify: boolean | null; // null: tasks don't have this switch
  repeats: boolean;
}

export function ComingUp({ groups }: { groups: { name: string; items: Item[] }[] }) {
  const router = useRouter();
  const [gone, setGone] = useState<ReadonlySet<string>>(new Set());
  const queue = useRef(Promise.resolve());
  const box = useRef<HTMLDivElement>(null);

  const hide = (id: string, on: boolean) =>
    setGone((old) => {
      const next = new Set(old);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  // One at a time and in order, so a quick Undo can't overtake what it undoes.
  function send(item: Item, actions: string[], failed?: () => void) {
    queue.current = queue.current.then(async () => {
      try {
        for (const action of actions) {
          const r = await fetch(`/api/${item.type}/${item.id}/${action}`, { method: "POST" });
          if (new URL(r.url).pathname === "/login") {
            window.location.href = "/login";
            return;
          }
          if (!r.ok) throw new Error(String(r.status));
        }
      } catch {
        failed?.();
        toast(`Couldn't save that: ${item.title}. Check your internet and try again.`);
      }
      router.refresh();
    });
  }

  async function takeAway(item: Item, action: string, back: string[] | null, text: string) {
    send(item, [action], () => hide(item.id, false));
    toast(
      text,
      back
        ? () => {
            hide(item.id, false);
            send(item, back);
          }
        : undefined
    );
    const row = box.current?.querySelector<HTMLElement>(`[data-id="${item.id}"]`);
    if (row && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      row.style.overflow = "hidden";
      await row.animate([{ height: `${row.offsetHeight}px`, opacity: 1 }, { height: "0", opacity: 0, paddingBlock: "0" }], {
        duration: 320,
        delay: 120,
        easing: "ease-in",
      }).finished;
      row.style.overflow = "";
    }
    hide(item.id, true);
  }

  function tick(item: Item, button: HTMLElement) {
    const back = item.type === "deadlines" ? "uncomplete" : "reopen";
    if (item.done) return send(item, [back]);
    const at = button.closest("li")?.querySelector(".name")?.getBoundingClientRect();
    if (at) feed({ text: item.title, left: at.left, top: at.top });
    // Finishing a repeating task already creates the next one, so there's no simple undo.
    void takeAway(item, "complete", item.type === "tasks" && item.repeats ? null : [back], `Done: ${item.title}`);
  }

  // Menus close when you click elsewhere or press Escape.
  useEffect(() => {
    const open = () => [...(box.current?.querySelectorAll<HTMLDetailsElement>("details[open]") ?? [])];
    const click = (e: MouseEvent) => open().forEach((d) => !d.contains(e.target as Node) && (d.open = false));
    const key = (e: KeyboardEvent) =>
      e.key === "Escape" &&
      open().forEach((d) => {
        d.open = false;
        d.querySelector("summary")?.focus();
      });
    document.addEventListener("click", click);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("click", click);
      document.removeEventListener("keydown", key);
    };
  }, []);

  const shown = groups.map((g) => ({ ...g, items: g.items.filter((i) => !gone.has(i.id)) })).filter((g) => g.items.length);
  return (
    <div ref={box}>
      {!shown.length && <p className="empty">Nothing here. Enjoy it!</p>}
      {shown.map((g) => (
        <div key={g.name}>
          <h3 className="day">{g.name}</h3>
          <ul>
            {g.items.map((item) => (
              <li key={item.id} data-id={item.id} className={`item${item.done ? " fed" : ""}`} style={{ "--dot": `var(--${item.dot})` } as React.CSSProperties}>
                <button className="tick" aria-pressed={item.done} aria-label={`${item.title}: done`} onClick={(e) => tick(item, e.currentTarget)}>
                  <i>
                    <svg viewBox="0 0 20 20" aria-hidden="true">
                      <path d="M3 11l5 5L17 5" fill="none" stroke="#1b1033" strokeWidth="4" />
                    </svg>
                  </i>
                </button>
                <div>
                  <span className="name">{item.title}</span>
                  <span className="meta">
                    {item.color && <b className="course" style={{ background: item.color }} />}
                    {item.about}
                  </span>
                  {item.note && <span className="meta">{item.note}</span>}
                </div>
                <Menu
                  item={item}
                  act={(action, text) => {
                    send(item, [action]);
                    toast(text);
                  }}
                  remove={() =>
                    takeAway(
                      item,
                      "delete",
                      // Restoring always turns reminders on, so turn them off again if they were.
                      item.notify === false ? ["restore", "toggle-notify"] : ["restore"],
                      `Moved to trash: ${item.title}`
                    )
                  }
                />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function Menu({ item, act, remove }: { item: Item; act: (action: string, text: string) => void; remove: () => void }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const button = (label: string, run: () => void) => (
    <button
      type="button"
      onClick={() => {
        if (ref.current) ref.current.open = false;
        run();
      }}
    >
      {label}
    </button>
  );
  return (
    <details ref={ref}>
      <summary aria-label={`More for ${item.title}`}>•••</summary>
      <div className="menu">
        {item.dated && button("Move by 1 day", () => act("snooze", `Moved by 1 day: ${item.title}`))}
        {item.notify !== null &&
          button(item.notify ? "Turn reminders off" : "Turn reminders on", () =>
            act("toggle-notify", `Reminders ${item.notify ? "off" : "on"}: ${item.title}`)
          )}
        {item.dated &&
          button(item.urgent ? "Not urgent anymore" : "Make it urgent", () =>
            act("toggle-urgent", item.urgent ? `Not urgent: ${item.title}` : `Urgent, Telegram will keep reminding you: ${item.title}`)
          )}
        {button("Delete", remove)}
      </div>
    </details>
  );
}
