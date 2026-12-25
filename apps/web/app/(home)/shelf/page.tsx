import { AlbumShelf } from "@/components/AlbumShelf";
import { getAlbums } from "@/lib/albums";

export const dynamic = "force-dynamic";

export default async function ShelfPage() {
  return <AlbumShelf saved={await getAlbums()} />;
}
