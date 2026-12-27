import Link from "next/link";
import { prisma } from "@course-dashboard/db";
import { formatUserDateTime } from "@course-dashboard/shared";
import { Cover } from "@/components/Brutal";
import { NoteCard } from "@/components/NoteCard";
import { Notice } from "@/components/Notice";
import { Scene } from "@/components/Scene";

export const dynamic = "force-dynamic";

export default async function NotesPage({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string;
    q?: string;
    formError?: string;
    added?: string;
    updated?: string;
    reminded?: string;
  }>;
}) {
  const params = await searchParams;
  const activeCategory = params.category?.trim() || null;
  const query = params.q?.trim() || null;

  const [categoryRows, total, notes] = await Promise.all([
    prisma.note.findMany({
      where: { deletedAt: null },
      distinct: ["category"],
      select: { category: true },
      orderBy: { category: "asc" },
    }),
    prisma.note.count({ where: { deletedAt: null } }),
    prisma.note.findMany({
      where: {
        deletedAt: null,
        category: activeCategory ?? undefined,
        ...(query
          ? {
              OR: [
                { content: { contains: query, mode: "insensitive" } },
                { category: { contains: query, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
      take: 200,
    }),
  ]);
  const categories = categoryRows.map((c) => c.category);
  const news = params.added
    ? "Note added."
    : params.updated
      ? "Note updated."
      : params.reminded
        ? "Reminder set. It’s in Coming up on the front page."
        : null;

  return (
    <>
      <Scene title="Notes" sub={total ? `${total} saved` : "Ideas, links, anything."} />
      <main className="wrap">
        {news && <Notice text={news} />}
        {params.formError && (
          <p className="problem" role="alert">
            {params.formError}
          </p>
        )}

        <form className="panel new-note" method="POST" action="/api/notes" aria-label="New note">
          <textarea className="field" name="content" aria-label="Note" placeholder="Note, link or idea" required rows={3} />
          <div className="new-note-end">
            <input
              className="field"
              name="category"
              aria-label="Category"
              placeholder="Category"
              required
              list="category-options"
              defaultValue={activeCategory ?? ""}
            />
            <button className="btn">Add note</button>
          </div>
          <datalist id="category-options">
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </form>

        <Cover empty={!total} what={total === 1 ? "1 note is covered." : `${total} notes are covered.`}>
        {categories.length > 0 && (
          <nav className="pills" aria-label="Categories">
            <Link href="/notes" aria-current={!activeCategory && !query ? "page" : undefined}>
              All
            </Link>
            {categories.map((c) => (
              <Link key={c} href={`/notes?category=${encodeURIComponent(c)}`} aria-current={activeCategory === c ? "page" : undefined}>
                {c}
              </Link>
            ))}
          </nav>
        )}

        {query && (
          <h2 className="found">
            Results for “{query}” ({notes.length})
          </h2>
        )}
        {notes.length === 0 ? (
          <p className="aside">{query ? "Nothing found. Try a shorter word." : "No notes yet. Write the first one above."}</p>
        ) : (
          <ul className="notes">
            {notes.map((n) => (
              <NoteCard key={n.id} id={n.id} category={n.category} content={n.content} dateLabel={formatUserDateTime(n.createdAt)} pinned={n.pinned} />
            ))}
          </ul>
        )}
        </Cover>

        <form className="search" method="GET" action="/notes" role="search">
          <input className="field" name="q" aria-label="Search notes" placeholder="Search notes" defaultValue={query ?? ""} key={query} />
          <button className="btn plain">Search</button>
        </form>
      </main>
    </>
  );
}
