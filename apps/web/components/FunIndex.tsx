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
          <h2>{cold(p.name)}</h2>
          <p>{cold(p.about)}</p>
        </a>
      </li>
    ))}
  </ul>
);

// The Fun page in the brutal look. Everything about the squad waits at the end: it can
// be opened like a list, or, while private things are covered, only by holding it.
export function FunIndex({ pages }: { pages: Page[] }) {
  const { cover } = useDash();
  const secret = pages.filter((p) => isCute(p.href));
  return (
    <>
      <Rows pages={pages.filter((p) => !isCute(p.href))} />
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
