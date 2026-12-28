"use client";

import Link from "next/link";
import { useDash } from "@/components/Dash";

// Someone's birthday, a debut day or Nauryz, on top of Today. On other days it isn't
// there, and a page left open changes at midnight by itself.
export function PartyNote() {
  const { brutal, cake, nauryz, preview } = useDash();
  if (brutal || (!cake && !nauryz)) return null;
  const room = preview ? `/room?preview=${preview}` : "/room";
  return (
    <section className="panel new-year" aria-labelledby="cakeH">
      <h2 id="cakeH">{nauryz ? "Happy Nauryz!" : cake!.title}</h2>
      {nauryz && (
        <p>
          <b lang="kk">Наурыз мейрамы құтты болсын!</b> The squad put on their best clothes, and there’s baursak in the pixel room.
        </p>
      )}
      {cake && <p>{nauryz ? `${cake.title} ${cake.text}` : cake.text}</p>}
      <p className="row">
        <Link className="btn" href={room}>
          Go to the party
        </Link>
        {preview && <a href="/">Close the preview</a>}
      </p>
    </section>
  );
}
