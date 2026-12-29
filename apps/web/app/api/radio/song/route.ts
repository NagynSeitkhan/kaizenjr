import { NextResponse, type NextRequest } from "next/server";
import { getStations, hearSong } from "@/lib/farNews";
import { editSave } from "@/lib/saves";
import { addSong, hasSong, readSongs, SONGS } from "@/lib/songs";

export const dynamic = "force-dynamic";
export const maxDuration = 20;

// The heart on the radio: asks the station what's on right now, and saves it.
export async function POST(req: NextRequest) {
  const id = ((await req.json().catch(() => null)) as { id?: unknown } | null)?.id;
  // Only stations from the dial, so this can't be sent to any other address.
  const station = typeof id === "string" ? (await getStations())?.find((s) => s.id === id) : undefined;
  if (!station) return NextResponse.json({ error: "Which station?" }, { status: 404 });
  const song = await hearSong(station);
  if (!song) return NextResponse.json({ song: null });
  let had = false;
  const now = Date.now();
  await editSave(SONGS, readSongs, (s) => {
    had = hasSong(s, song);
    return had ? s : addSong({ id: `s${now.toString(36)}`, at: now, song, station: station.name })(s);
  });
  return NextResponse.json({ song, had });
}
