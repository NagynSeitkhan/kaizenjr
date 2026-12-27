"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Hide, useCold } from "@/components/Brutal";
import { useDash } from "@/components/Dash";
import { Menu } from "@/components/Menu";
import { act } from "@/lib/act";
import { doneHere, feed, newsStore, toast } from "@/lib/stage";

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

// "bare" is for the week, where the day is already the heading.
export function ComingUp({ groups, bare }: { groups: { name: string; items: Item[] }[]; bare?: boolean }) {
  const router = useRouter();
  const { cover } = useDash();
  const cold = useCold();
  const about = (text: string, item: Item) => (cover ? `${text}.` : `${text}: ${item.title}`); // no covered titles in messages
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

  // Something changed on another device, so get the new list. What's done there slides away first.
  const news = useSyncExternalStore(newsStore.subscribe, newsStore.get, newsStore.server);
  const heard = useRef(news?.stamp);
  useEffect(() => {
    if (!news || news.stamp === heard.current) return;
    const first = !heard.current;
    heard.current = news.stamp;
    const items = groups.flatMap((g) => g.items);
    const done = news.done.filter((d) => !doneHere.has(d.id) && items.some((i) => i.id === d.id && !i.done));
    if (first && !done.length) return;
    void queue.current.then(() => Promise.all(done.map((d) => slideOut(d.id)))).then(() => router.refresh());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [news]);
  // A hidden row that's really gone can be forgotten, so it shows again if it comes back.
  useEffect(() => {
    const here = new Set(groups.flatMap((g) => g.items.map((i) => i.id)));
    setGone((old) => ([...old].every((id) => here.has(id)) ? old : new Set([...old].filter((id) => here.has(id)))));
  }, [groups]);

  // One at a time and in order, so a quick Undo can't overtake what it undoes.
  function send(item: Item, actions: string[], failed?: () => void) {
    queue.current = queue.current.then(async () => {
      try {
        for (const action of actions) await act(`/api/${item.type}/${item.id}/${action}`);
      } catch {
        failed?.();
        toast(`${about("Couldn't save that", item)}${cover ? "" : "."} Check your internet and try again.`);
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
            doneHere.delete(item.id);
            send(item, back);
          }
        : undefined
    );
    await slideOut(item.id);
  }
  async function slideOut(id: string) {
    const row = box.current?.querySelector<HTMLElement>(`[data-id="${id}"]`);
    if (row && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      row.style.overflow = "hidden";
      await row.animate([{ height: `${row.offsetHeight}px`, opacity: 1 }, { height: "0", opacity: 0, paddingBlock: "0" }], {
        duration: 320,
        delay: 120,
        easing: "ease-in",
      }).finished;
      row.style.overflow = "";
    }
    hide(id, true);
  }

  function tick(item: Item, button: HTMLElement) {
    const back = item.type === "deadlines" ? "uncomplete" : "reopen";
    if (item.done) return send(item, [back]);
    doneHere.add(item.id);
    const at = button.closest("li")?.querySelector(".name")?.getBoundingClientRect();
    if (at) feed({ text: item.title, left: at.left, top: at.top });
    // Finishing a repeating task already creates the next one, so there's no simple undo.
    void takeAway(item, "complete", item.type === "tasks" && item.repeats ? null : [back], about("Done", item));
  }

  function choices(item: Item): [string, () => void][] {
    const now = (label: string, action: string, text: string): [string, () => void] => [
      label,
      () => {
        send(item, [action]);
        toast(about(text, item));
      },
    ];
    const list: [string, () => void][] = [];
    if (item.dated) list.push(now("Move by 1 day", "snooze", "Moved by 1 day"));
    if (item.notify !== null)
      list.push(item.notify ? now("Turn reminders off", "toggle-notify", "Reminders off") : now("Turn reminders on", "toggle-notify", "Reminders on"));
    if (item.dated)
      list.push(
        item.urgent
          ? now("Not urgent anymore", "toggle-urgent", "Not urgent")
          : now("Make it urgent", "toggle-urgent", "Urgent, Telegram will keep reminding you")
      );
    // Restoring always turns reminders on, so turn them off again if they were.
    const back = item.notify === false ? ["restore", "toggle-notify"] : ["restore"];
    list.push(["Delete", () => void takeAway(item, "delete", back, about("Moved to trash", item))]);
    return list;
  }

  const shown = groups.map((g) => ({ ...g, items: g.items.filter((i) => !gone.has(i.id)) })).filter((g) => g.items.length);
  return (
    <div ref={box}>
      {!shown.length && !bare && <p className="empty">{cold("Nothing here. Enjoy it!")}</p>}
      {shown.map((g) => (
        <div key={g.name}>
          {!bare && <h3 className="day">{g.name}</h3>}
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
                  <span className="name">
                    <Hide>{item.title}</Hide>
                  </span>
                  <span className="meta">
                    {item.color && <b className="course" style={{ background: item.color }} />}
                    {item.about}
                  </span>
                  {item.note && !cover && <span className="meta">{item.note}</span>}
                </div>
                <Menu about={item.title} items={choices(item)} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
