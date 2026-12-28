"use client";

import { useEffect, useState, type ReactNode } from "react";

export interface Group {
  name: string;
  pages: { href: string; name: string; about: string; icon: ReactNode }[];
}
const PICKED = "dash-fun"; // until you close the tab, so Back brings you to the same group

export function FunGroups({ groups }: { groups: Group[] }) {
  const [picked, setPicked] = useState("");
  useEffect(() => {
    try {
      setPicked(sessionStorage.getItem(PICKED) ?? "");
    } catch {}
  }, []);
  const pick = (name: string) => {
    setPicked(name);
    try {
      sessionStorage.setItem(PICKED, name);
    } catch {}
  };
  const one = groups.find((g) => g.name === picked);
  return (
    <>
      <div className="topics fun-groups" role="group" aria-label="Show">
        <button aria-pressed={!one} onClick={() => pick("")}>
          Everything
        </button>
        {groups.map((g) => (
          <button key={g.name} aria-pressed={g === one} onClick={() => pick(g.name)}>
            {g.name}
          </button>
        ))}
      </div>
      {(one ? [one] : groups).map((g) => (
        <section key={g.name} className="fun-group" aria-labelledby={`fun-${groups.indexOf(g)}`}>
          <h2 id={`fun-${groups.indexOf(g)}`}>{g.name}</h2>
          <div className="games">
            {g.pages.map((p) => (
              <a key={p.href} className="panel" href={p.href}>
                <svg viewBox="0 0 48 48" aria-hidden="true">
                  {p.icon}
                </svg>
                <div>
                  <h3>{p.name}</h3>
                  <p className="sub">{p.about}</p>
                </div>
              </a>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
