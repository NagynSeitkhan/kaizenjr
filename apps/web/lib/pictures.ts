// Pictures that belong to an essay or an album. They're made smaller in the
// browser and kept in the database, so only someone logged in can open them.
export const pictureUrl = (id: string) => `/api/pictures/${id}`;
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export async function savePicture(file: Blob, longest = 1500): Promise<string> {
  const image = await createImageBitmap(file, { imageOrientation: "from-image" });
  const size = Math.min(1, longest / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * size));
  canvas.height = Math.max(1, Math.round(image.height * size));
  const draw = canvas.getContext("2d")!;
  draw.fillStyle = "#fff";
  draw.fillRect(0, 0, canvas.width, canvas.height);
  draw.imageSmoothingQuality = "high";
  draw.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const small = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85));
  if (!small) throw new Error("This picture can't be read");
  const id = newId();
  const res = await fetch(pictureUrl(id), { method: "PUT", body: small, headers: { "Content-Type": "image/jpeg" }, redirect: "manual" });
  if (!res.ok) throw new Error(`Saving the picture failed (${res.status})`);
  return id;
}
export const deletePicture = (id: string) => void fetch(pictureUrl(id), { method: "DELETE" }).catch(() => undefined);
