"use client";

import { useEffect, useRef, useState } from "react";
import { useDash } from "@/components/Dash";
import type { Inside } from "@/lib/room";
import { drawRoom, drawWallpaper, peopleIn } from "@/lib/roomPhoto";
import { toast } from "@/lib/stage";

// Your room in a little house, as a phone wallpaper. It's made on this device.
export function RoomPhoto({ room, dark }: { room: Inside; dark: boolean }) {
  const { day, party, fireworks, season, weather } = useDash();
  const box = useRef<HTMLDialogElement>(null);
  const [night, setNight] = useState<boolean | null>(null); // null while it's closed
  const [photo, setPhoto] = useState<{ url: string; file: File } | null>(null);
  const now = useRef(room);
  now.current = room;

  const winter = weather ? weather.ground : season === "snow";
  const falls = weather?.falls ?? null;
  useEffect(() => {
    const place = document.querySelector(".room");
    if (night === null || !place) return;
    let gone = false;
    let url = "";
    void (async () => {
      const canvas = document.createElement("canvas");
      const people = await peopleIn(place, party);
      drawWallpaper(canvas, now.current, { night, falls, fireworks: fireworks && night }, people, winter);
      const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
      if (gone) return;
      if (!blob) throw new Error("no picture");
      url = URL.createObjectURL(blob);
      setPhoto({ url, file: new File([blob], `my-room-${day}.png`, { type: "image/png" }) });
    })().catch(() => {
      if (gone) return;
      box.current?.close();
      toast("The photo didn’t work this time. Try again.");
    });
    return () => {
      gone = true;
      if (url) URL.revokeObjectURL(url);
      setPhoto(null);
    };
  }, [night, falls, fireworks, party, winter, day]);

  function save() {
    if (!photo) return;
    // Phones have a share menu with "Save Image". Computers just download it.
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [photo.file] })) {
      void navigator.share({ files: [photo.file] }).catch((e: Error) => e.name !== "AbortError" && toast("That didn’t work. Hold your finger on the picture to save it."));
      return;
    }
    Object.assign(document.createElement("a"), { href: photo.url, download: photo.file.name }).click();
  }

  return (
    <>
      <button
        className="btn plain"
        onClick={() => {
          setNight(dark);
          box.current?.showModal();
        }}
      >
        Take a photo
      </button>
      <dialog ref={box} className="room-photo" aria-labelledby="photoH" onClose={() => setNight(null)} onClick={(e) => e.target === box.current && box.current.close()}>
        <div className="phone">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {photo && <img src={photo.url} alt="Your room in a small pixel house" />}
        </div>
        <div>
          <h2 id="photoH">Your room as a wallpaper</h2>
          <div className="kinds" role="group" aria-label="Time of day">
            <button type="button" aria-pressed={night === false} onClick={() => setNight(false)}>
              Day
            </button>
            <button type="button" aria-pressed={!!night} onClick={() => setNight(true)}>
              Night
            </button>
          </div>
          <p className="sub">On your phone, choose Save Image. Then open it in Photos and set it as your wallpaper.</p>
          <div className="row">
            <button className="btn" onClick={save} disabled={!photo}>
              Save the photo
            </button>
            <button className="btn plain" onClick={() => box.current?.close()}>
              Close
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}

// How the room looked, on the Memory shelf.
export function RoomPicture({ room, label }: { room: Inside; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (canvas.current) drawRoom(canvas.current, room);
  }, [room]);
  return <canvas ref={canvas} width={640} height={416} role="img" aria-label={label} />;
}
