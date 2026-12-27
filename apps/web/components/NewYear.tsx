"use client";

import Link from "next/link";
import { useDash } from "@/components/Dash";

export interface Recap {
  since: string;
  facts: { name: string; value: string }[];
}
// What you did so far, on January 1. A page left open the evening before shows it
// at midnight by itself.
export function NewYear({ recap, preview }: { recap: Recap; preview: boolean }) {
  const { day, brutal } = useDash();
  if (brutal || (!preview && !day.endsWith("-01-01"))) return null;
  return (
    <section className="panel new-year" aria-labelledby="yearH">
      <h2 id="yearH">Happy New Year!</h2>
      <p className="sub">{recap.facts.length ? `Look what you did since ${recap.since}:` : "This year starts here."}</p>
      {recap.facts.length > 0 && (
        <dl className="totals">
          {recap.facts.map(({ name, value }) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      <p className="row">
        <Link className="btn" href={preview ? "/room?preview=party" : "/room"}>
          Go to the party
        </Link>
        {preview && <a href="/">Close the preview</a>}
      </p>
    </section>
  );
}
