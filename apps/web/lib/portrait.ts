import type { Member } from "@/components/Face";
import type { Star } from "@/lib/fancam";
import type { Character } from "@/lib/stage";

// Someone as a picture for a canvas: your own character, or a drawn one made into a picture.
export const load = (src: string) =>
  new Promise<HTMLImageElement>((done, fail) => {
    const i = new Image();
    i.onload = () => done(i);
    i.onerror = () => fail(new Error("no picture"));
    i.src = src;
  });
export type Portrait = Omit<Pick<Star, "picture" | "w" | "h" | "eyes" | "far">, "picture"> & { picture: HTMLImageElement };
export async function pictureOf(member: Member, art: Character | undefined, face: string | undefined): Promise<Portrait> {
  if (art) {
    const picture = await load(art.src);
    const [a, b] = art.eyes ?? [];
    return {
      picture,
      w: picture.naturalWidth,
      h: picture.naturalHeight,
      eyes: a && b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : { x: 0.5, y: 0.3 },
      far: a && b ? Math.max(0.12, Math.abs(b.x - a.x)) : 0.3,
    };
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-120 -248 240 262" width="960" height="1048">${face ?? ""}</svg>`;
  return { picture: await load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`), w: 960, h: 1048, eyes: { x: 0.5, y: 0.61 }, far: 0.26 };
}

// Phones have a share menu with "Save Image". Computers just download it.
export function savePicture(file: File, url: string, sorry: () => void) {
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    void navigator.share({ files: [file] }).catch((e: Error) => e.name !== "AbortError" && sorry());
    return;
  }
  Object.assign(document.createElement("a"), { href: url, download: file.name }).click();
}
