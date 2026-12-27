"use client";

import Link from "next/link";
import type { Facts } from "@/lib/chat";
import { reportsOf, type Report } from "@/lib/reports";

const Log = ({ list }: { list: Report[] }) => (
  <ul className="log">
    {list.map((r, i) => (
      <li key={r.text} data-alert={r.alert || undefined} style={{ animationDelay: `${i * 90}ms` }}>
        <b>Unit 0{r.unit}</b>
        <p>{r.text}</p>
      </li>
    ))}
  </ul>
);

// The group chat in the brutal look. The real one waits, nothing in it counts as read.
export function ReportsPanel({ facts }: { facts: Facts }) {
  const all = reportsOf(facts);
  const alerts = all.filter((r) => r.alert).length;
  return (
    <section className="panel reports" aria-labelledby="chatH">
      <div className="panel-head">
        <h2 id="chatH">Reports</h2>
        <Link href="/chat">Read all {all.length}</Link>
      </div>
      <div className="panel-body">
        <p className="sub">{alerts ? `${alerts} need${alerts === 1 ? "s" : ""} attention` : "Nothing needs attention"}</p>
        <Log list={[...all.filter((r) => r.alert).slice(0, 2), ...all.filter((r) => !r.alert).slice(-2)]} />
      </div>
    </section>
  );
}
export function ReportsPage({ facts }: { facts: Facts }) {
  return (
    <section className="panel reports big" aria-label="Today’s reports">
      <Log list={reportsOf(facts)} />
      <p className="end">End of report.</p>
    </section>
  );
}
