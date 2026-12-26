"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent } from "react";
import { useDash } from "@/components/Dash";
import { RoomPicture } from "@/components/RoomPhoto";
import { Scene } from "@/components/Scene";
import type { Album } from "@/lib/albums";
import { pictureUrl, savePicture } from "@/lib/pictures";
import { artStore, petStore, toast } from "@/lib/stage";

// January to December. Each month's sleeve and side strip have their own color.
const COLORS = ["#8fd3ff", "#ffb3cf", "#b9e77a", "#ffc2e2", "#ffe06b", "#7fe0c8", "#ff9d7a", "#ffcf4d", "#c9b6ff", "#ffa64d", "#dbbf9f", "#ff8da0"];
const colorOf = (month: string) => COLORS[Number(month.slice(5)) - 1];
const monthName = (month: string) => new Date(`${month}-15T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "long" });
const nextMonthName = (month: string) => new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 15)).toLocaleDateString("en-US", { timeZone: "UTC", month: "long" });

const isLong = (title: string) => title.length > 16 || undefined;
type Own = Pick<Album, "title" | "line" | "pic">;

export function AlbumShelf({ saved }: { saved: Album[] }) {
  const { day } = useDash();
  const asked = useSearchParams().get("month");
  const [mine, setMine] = useState<Record<string, Partial<Own>>>({});
  const albums = saved.map((a) => ({ ...a, ...mine[a.month] }));
  const now = day.slice(0, 7);
  const released = albums.filter((a) => a.month < now);
  const fresh = Number(day.slice(8)) <= 7 ? released[released.length - 1] : undefined; // last month's album just came out
  const open = albums.find((a) => a.month === asked) ?? fresh ?? albums[albums.length - 1];
  const years = [...new Set(albums.map((a) => a.month.slice(0, 4)))].reverse();

  const change = (month: string, what: Partial<Own>) => setMine((old) => ({ ...old, [month]: { ...old[month], ...what } }));
  const pick = (e: MouseEvent, month: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    window.history.pushState(null, "", `/shelf?month=${month}`);
    document.querySelector(".album")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };

  return (
    <>
      <Scene title="Memory shelf" sub={released.length ? `${released.length} ${released.length === 1 ? "album" : "albums"} out, one in the studio` : "Your first album is in the studio."} />
      <main className="wrap">
        <AlbumPage key={open.month} album={open} now={now} fresh={open === fresh} change={(what) => change(open.month, what)} />
        {albums.length > 1 &&
          years.map((year) => (
            <section key={year} className="discography" aria-labelledby={`y${year}`}>
              <h2 id={`y${year}`}>{year}</h2>
              <ul>
                {albums
                  .filter((a) => a.month.startsWith(year))
                  .reverse()
                  .map((a) => (
                    <li key={a.month}>
                      <a href={`/shelf?month=${a.month}`} onClick={(e) => pick(e, a.month)} aria-current={a === open ? "true" : undefined}>
                        <Cover album={a} />
                        <b>{a.title || monthName(a.month)}</b>
                        <span>{a.month === now ? "Still recording" : monthName(a.month)}</span>
                      </a>
                    </li>
                  ))}
              </ul>
            </section>
          ))}
      </main>
    </>
  );
}

function AlbumPage({ album, now, fresh, change }: { album: Album; now: string; fresh: boolean; change: (what: Partial<Own>) => void }) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const waiting = useRef<Partial<Own>>({});
  const timer = useRef(0);

  async function send() {
    clearTimeout(timer.current);
    const what = waiting.current;
    if (!Object.keys(what).length) return true;
    waiting.current = {};
    try {
      const res = await fetch(`/api/albums/${album.month}`, { method: "PUT", body: JSON.stringify(what), headers: { "Content-Type": "application/json" }, redirect: "manual", keepalive: true });
      if (!res.ok) throw new Error();
      setStatus("Saved");
      return true;
    } catch {
      waiting.current = { ...what, ...waiting.current };
      setStatus("Not saved. Trying again...");
      timer.current = window.setTimeout(send, 4000);
      return false;
    }
  }
  const save = (what: Partial<Own>, soon = 700) => {
    change(what);
    Object.assign(waiting.current, what);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(send, soon);
  };
  const latest = useRef(send);
  latest.current = send;
  useEffect(() => {
    const leave = () => void latest.current(); // don't lose the last words
    window.addEventListener("pagehide", leave);
    return () => {
      window.removeEventListener("pagehide", leave);
      leave();
    };
  }, []);

  async function photo(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try {
      save({ pic: await savePicture(file, 1200) }, 0);
    } catch {
      toast("The photo didn’t save. Check your internet and try again.");
    }
    setBusy(false);
  }

  const name = monthName(album.month);
  return (
    <section className="album" aria-label={`${name} album`}>
      <div className="case">
        <span className="disc" aria-hidden="true" style={{ "--c": colorOf(album.month) } as CSSProperties} />
        <Cover album={album} />
      </div>
      <div className="panel">
        <p className="sub">{album.month === now ? `Still recording. It comes out on ${nextMonthName(album.month)} 1.` : fresh ? `${name} is out now!` : `${name} ${album.month.slice(0, 4)}`}</p>
        <input
          className="album-title"
          data-long={isLong(album.title)}
          aria-label="Album title"
          placeholder={name}
          maxLength={60}
          value={album.title}
          onChange={(e) => save({ title: e.target.value })}
          autoComplete="off"
        />
        {album.tracks.length ? (
          <ol className="tracks">
            {album.tracks.map((t) => (
              <li key={t.name}>
                <b>{t.name}</b>
                <span>{t.about}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="no-tracks">No tracks yet. Tick a habit or a task and the first one is recorded.</p>
        )}
        <label className="album-line">
          What to remember
          <textarea className="field" rows={2} maxLength={300} placeholder="One line about this month" value={album.line} onChange={(e) => save({ line: e.target.value })} />
        </label>
        <div className="row">
          <label className={`btn${busy ? " busy" : ""}`}>
            {busy ? "Saving..." : album.pic ? "Change the photo" : "Add a photo"}
            <input
              className="sr"
              type="file"
              accept="image/*"
              disabled={busy}
              onChange={(e) => {
                void photo(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
          {album.pic && (
            <button className="btn plain" onClick={() => window.confirm("Take this photo off the cover? It’s deleted here.") && save({ pic: "" }, 0)}>
              Remove it
            </button>
          )}
          <span role="status" className="desk-status">
            {status}
          </span>
        </div>
      </div>
      {album.room && (
        <figure className="room-then">
          <RoomPicture room={album.room} label={`The pixel room in ${name}`} />
          <figcaption>{album.month === now ? "The room so far" : `The room in ${name}`}</figcaption>
        </figure>
      )}
    </section>
  );
}

// A square sleeve with a paper strip down its side, like imported CDs have.
function Cover({ album }: { album: Album }) {
  return (
    <span className={`cover${album.pic ? " photo" : ""}`} style={{ "--c": colorOf(album.month) } as CSSProperties}>
      <span className="strip" aria-hidden="true">
        {monthName(album.month)} <i>{album.month.slice(0, 4)}</i>
      </span>
      {album.pic ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={pictureUrl(album.pic)} alt="" />
      ) : (
        <PetArt titled={!!album.title} />
      )}
      {album.title && (
        <span className="name" data-long={isLong(album.title)} aria-hidden="true">
          <span>{album.title}</span>
        </span>
      )}
    </span>
  );
}

// Until there's a photo, whoever you're feeding is on the cover.
function PetArt({ titled }: { titled: boolean }) {
  const pet = useSyncExternalStore(petStore.subscribe, petStore.get, petStore.server);
  const art = useSyncExternalStore(artStore.subscribe, artStore.get, artStore.server).filter((c) => !c.off);
  if (!pet) return null;
  if (pet.kind === "custom")
    return (
      <span className={`cast${titled ? " titled" : ""}`} data-many={art.length > 3 || undefined}>
        {art.slice(0, 6).map((c) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={c.id} src={c.src} alt="" />
        ))}
      </span>
    );
  const squad = pet.kind === "squad";
  return (
    <svg className={squad ? "squad" : undefined} data-mood="thriving" viewBox={squad ? "-215 -300 430 330" : "-130 -280 260 310"} aria-hidden="true">
      <g dangerouslySetInnerHTML={{ __html: pet.drawing }} />
      {!squad && pet.over && <g dangerouslySetInnerHTML={{ __html: pet.over }} />}
    </svg>
  );
}
