/**
 * Verklein een afbeelding in de browser vóór upload: max ~800px, JPEG ~0.8.
 * Scheelt opslag en laadtijd; geen serverkosten.
 */
export async function fotoVerkleinen(file: File, maxZijde = 800, kwaliteit = 0.8): Promise<Blob> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = dataUrl;
  });

  let { width, height } = img;
  if (width > maxZijde || height > maxZijde) {
    if (width >= height) {
      height = Math.round((height * maxZijde) / width);
      width = maxZijde;
    } else {
      width = Math.round((width * maxZijde) / height);
      height = maxZijde;
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.drawImage(img, 0, 0, width, height);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", kwaliteit)
  );
  return blob || file;
}
