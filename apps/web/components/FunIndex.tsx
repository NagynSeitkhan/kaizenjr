"use client";

import { useDash } from "@/components/Dash";
import { cold, isCute } from "@/lib/brutal";

interface Page {
  href: string;
  name: string;
  about: string;
}
const Rows = ({ pages }: { pages: Page[] }) => (
  <ul className="index">
    {pages.map((p) => (
      <li key={p.href}>
        <a href={p.href}>
          <h3>{cold(p.name)}</h3>
          <p>{cold(p.about)}</p>
        </a>
      </li>
    ))}
  </ul>
);

// The Fun page in the brutal look. Everything about the squad waits at the end: it can
// be opened like a list, or, while private things are covered, only by holding it.
export function FunIndex({ groups }: { groups: { name: string; pages: Page[] }[] }) {
  const { cover } = useDash();
  const secret = groups.flatMap((g) => g.pages.filter((p) => isCute(p.href)));
  const open = groups.map((g) => ({ ...g, pages: g.pages.filter((p) => !isCute(p.href)) })).filter((g) => g.pages.length);
  return (
    <>
      {open.map((g, i) => (
        <section key={g.name} className="index-group" aria-labelledby={`fun-${i}`}>
          <h2 id={`fun-${i}`}>{cold(g.name)}</h2>
          <Rows pages={g.pages} />
        </section>
      ))}
      {cover ? (
        <div className="restricted" data-hold>
          <h2>Restricted</h2>
          <p>{secret.length} files. Hold for 2 seconds to open.</p>
        </div>
      ) : (
        <details className="restricted">
          <summary>
            <h2>Restricted</h2>
            <p>{secret.length} files</p>
          </summary>
          <Rows pages={secret} />
        </details>
      )}
    </>
  );
}
