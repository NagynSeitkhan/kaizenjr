"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface Saved<T> {
  version: number;
  value: T;
}

// One row of FunSave as React state. Every change is a small function. If another
// device saved first, the same change is made again on top of its newer save, so
// nobody's words get lost.
export function useSave<T>(key: string, read: (x: unknown) => T, first: Saved<T>) {
  const [value, setValue] = useState(first.value);
  const [problem, setProblem] = useState(false);
  const now = useRef(first);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const waiting = useRef(0);
  const url = `/api/fun/${key}`;

  const take = useCallback(
    (version: number, x: unknown) => {
      now.current = { version, value: read(x) };
      return now.current;
    },
    [read]
  );

  const change = useCallback(
    (edit: (x: T) => T): Promise<boolean> => {
      setValue((x) => edit(x));
      waiting.current++;
      const job = queue.current.then(async () => {
        try {
          for (let i = 0; i < 5; i++) {
            const next = edit(now.current.value);
            const res = await fetch(url, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ base: now.current.version, value: next }) });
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
        if (!--waiting.current) setValue(now.current.value); // what's really saved
        return ok;
      });
      queue.current = job;
      return job;
    },
    [take, url]
  );

  // Coming back to the page brings what other devices saved.
  const check = useCallback(async () => {
    if (document.visibilityState !== "visible" || waiting.current) return;
    try {
      const data = await (await fetch(`${url}?since=${now.current.version}`)).json();
      if (waiting.current || !("value" in data)) return;
      setValue(take(data.version, data.value).value);
    } catch {}
  }, [take, url]);
  useEffect(() => {
    document.addEventListener("visibilitychange", check);
    addEventListener("focus", check);
    return () => {
      document.removeEventListener("visibilitychange", check);
      removeEventListener("focus", check);
    };
  }, [check]);

  return { value, change, problem, check };
}
