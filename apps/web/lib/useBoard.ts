"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { GOALS, readBoard, type Board } from "@/lib/goals";

export interface Saved {
  version: number;
  board: Board;
}
const URL = `/api/fun/${GOALS}`;

// Every change is a small function. If another device saved first, the same
// change is made again on top of its newer board, so nobody's words get lost.
export function useBoard(first: Saved) {
  const [board, setBoard] = useState(first.board);
  const [problem, setProblem] = useState(false);
  const now = useRef(first);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const waiting = useRef(0);

  const take = useCallback((version: number, value: unknown) => {
    now.current = { version, board: readBoard(value) };
    return now.current;
  }, []);

  const change = useCallback(
    (edit: (b: Board) => Board): Promise<boolean> => {
      setBoard((b) => edit(b));
      waiting.current++;
      const job = queue.current.then(async () => {
        try {
          for (let i = 0; i < 5; i++) {
            const next = edit(now.current.board);
            const res = await fetch(URL, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ base: now.current.version, value: next }) });
            const data = await res.json();
            if (res.ok) {
              take(data.version, next);
              setProblem(false);
              return true;
            }
            if (res.status !== 409) break;
            take(data.version, data.value);
          }
        } catch {}
        setProblem(true);
        return false;
      }).then((ok) => {
        if (!--waiting.current) setBoard(now.current.board); // what's really saved
        return ok;
      });
      queue.current = job;
      return job;
    },
    [take]
  );

  // Coming back to the page brings what other devices saved.
  useEffect(() => {
    const look = async () => {
      if (document.visibilityState !== "visible" || waiting.current) return;
      try {
        const data = await (await fetch(`${URL}?since=${now.current.version}`)).json();
        if (waiting.current || !("value" in data)) return;
        setBoard(take(data.version, data.value).board);
      } catch {}
    };
    document.addEventListener("visibilitychange", look);
    addEventListener("focus", look);
    return () => {
      document.removeEventListener("visibilitychange", look);
      removeEventListener("focus", look);
    };
  }, [take]);

  return { board, change, problem };
}

export const setCheck = (id: string, month: string, check: Board["list"][number]["checks"][string] | null) => (b: Board): Board => ({
  ...b,
  list: b.list.map((g) => {
    if (g.id !== id) return g;
    const checks = { ...g.checks };
    if (check) checks[month] = check;
    else delete checks[month];
    return { ...g, checks };
  }),
});
