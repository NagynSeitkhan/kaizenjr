import { unstable_cache } from "next/cache";
import { dayKey } from "@/lib/items";
import { KINDS, LAST, PATCHES, type Kind, type Patch } from "@/lib/patches";

// The newest updates, straight from GitHub. The repo is public, so this needs no key.
// Asked at most once an hour, and again after every update.
const FROM = "https://api.github.com/repos/NagynSeitkhan/kaizenjr/commits?per_page=60";
const LINE = new RegExp(`^(${KINDS.join("|")}): (.+)$`);
const TAILS = ["Nobody was hurt.", "Bun was in the room when it happened.", "It seemed important at the time.", "You may not notice. That’s the point.", "The squad clapped, politely.", "Tested by one bunny.", "No further questions."];

interface Commit {
  title: string;
  body: string;
  at: string;
}
const ask = unstable_cache(
  async (): Promise<Commit[]> => {
    const res = await fetch(FROM, { headers: { Accept: "application/vnd.github+json", "User-Agent": "dashboard" }, cache: "no-store", signal: AbortSignal.timeout(6000) });
    if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
    const list: { commit?: { message?: string; committer?: { date?: string } } }[] = await res.json();
    return list.map(({ commit }) => {
      const [title = "", ...body] = (commit?.message ?? "").split("\n");
      return { title, body: body.join("\n"), at: commit?.committer?.date ?? "" };
    });
  },
  ["commits", process.env.VERCEL_GIT_COMMIT_SHA ?? ""],
  { revalidate: 3600 }
);

function tell(c: Commit): Patch {
  const notes = c.body.split("\n").flatMap((l): [Kind, string][] => {
    const m = LINE.exec(l.trim());
    return m ? [[m[1] as Kind, m[2].replaceAll("'", "’")]] : [];
  });
  const name = /^Update: (.+)$/m.exec(c.body)?.[1];
  const day = dayKey(new Date(c.at));
  const title = c.title.replaceAll("'", "’");
  if (notes.length) return { day, name: name ?? title, notes };
  const n = [...c.title].reduce((a, x) => (a * 31 + x.charCodeAt(0)) >>> 0, 7);
  return { day, name: "A small one", notes: [[/^fix/i.test(c.title) ? "Fixed" : "New", `${title.replace(/\.$/, "")}. ${TAILS[n % TAILS.length]}`]] };
}

export async function getPatches(): Promise<{ list: Patch[]; failed: boolean }> {
  try {
    const all = await ask();
    const told = all.findIndex((c) => c.title === LAST);
    const fresh = all.slice(0, told < 0 ? all.length : told).filter((c) => c.title && c.at && !c.title.startsWith("Merge "));
    return { list: [...fresh.map(tell), ...PATCHES], failed: false };
  } catch (err) {
    console.error("Patch notes:", err instanceof Error ? err.message : err);
    return { list: PATCHES, failed: true };
  }
}
