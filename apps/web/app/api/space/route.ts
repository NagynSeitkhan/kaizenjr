import { NextResponse } from "next/server";
import { getPhoto, getSpace } from "@/lib/spaceNews";

export const dynamic = "force-dynamic";

// When the space station flies over, and a small version of NASA's photo. The browser
// asks once in a few hours.
export async function GET() {
  const [space, photo] = await Promise.all([getSpace(), getPhoto()]);
  const answer = space || photo ? { space, photo: photo && { day: photo.day, title: photo.title, poster: photo.poster } } : null;
  return NextResponse.json(answer, { headers: { "Cache-Control": space && photo ? "private, max-age=1800" : "no-store" } });
}
