import Link from "next/link";
import { cardStyle, pageTitleStyle } from "@/lib/ui";

export const dynamic = "force-dynamic";

// Self-contained pages in public/fun, behind the login like everything else
// (middleware.ts). The study pet and time capsule sync through /api/fun/[key];
// the others keep their data in the browser only.
const PAGES = [
  { file: "habit-pet", name: "Study pet", about: "The IELTS plan, with a pet that grows when you do it" },
  { file: "speaking-roulette", name: "Speaking roulette", about: "A random Part 2 card, two minutes, and a recording to listen back to" },
  { file: "time-capsule", name: "Time capsule", about: "A letter, predictions and dares, locked until next December" },
  { file: "life-in-weeks", name: "Life in weeks", about: "Every week of your life, with photos and notes" },
  { file: "youtube-wrapped", name: "YouTube Wrapped", about: "Drop your Google Takeout zip to see your year" },
];

export default function FunPage() {
  return (
    <main style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <h1 style={pageTitleStyle}>Fun</h1>
        <Link href="/" style={{ color: "#8b93a7", fontSize: 14 }}>
          ← Dashboard
        </Link>
      </header>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 12 }}>
        {PAGES.map((p) => (
          <a key={p.file} href={`/fun/${p.file}.html`} style={{ ...cardStyle, color: "inherit", textDecoration: "none" }}>
            <strong>{p.name}</strong>
            <p style={{ margin: "4px 0 0", fontSize: 14, color: "#8b93a7" }}>{p.about}</p>
          </a>
        ))}
      </div>

      <p style={{ margin: 0, fontSize: 13, color: "#8b93a7" }}>
        The pet and the time capsule are the same on all your devices. Life in weeks, your recordings and YouTube Wrapped stay in
        the browser you used, because photos and audio are too big to sync.
      </p>
    </main>
  );
}
