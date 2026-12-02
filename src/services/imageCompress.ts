/**
 * Compresses large camera/tablet photos on the client before saving to IndexedDB / Supabase Storage.
 * Shrinks typical 4-5 MB tablet photos to ~150-250 KB while keeping handwritten text crisp.
 * PDFs, HTML presentations, and small images (< 200 KB) are left untouched.
 */
export async function compressImageIfNeeded(file: File): Promise<File> {
  if (!file.type.startsWith('image/') || file.type === 'image/svg+xml' || file.size <= 200 * 1024) {
    return file;
  }
  if (typeof document === 'undefined' || typeof createImageBitmap === 'undefined') {
    return file;
  }

  try {
    const bitmap = await createImageBitmap(file);
    const maxDim = 1600;
    let targetW = bitmap.width;
    let targetH = bitmap.height;
    if (targetW > maxDim || targetH > maxDim) {
      const ratio = Math.min(maxDim / targetW, maxDim / targetH);
      targetW = Math.round(targetW * ratio);
      targetH = Math.round(targetH * ratio);
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close();
      return file;
    }

    ctx.drawImage(bitmap, 0, 0, targetW, targetH);
    bitmap.close();

    const compressedBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.8)
    );

    if (!compressedBlob || compressedBlob.size >= file.size) {
      return file;
    }

    const nextName = file.name.replace(/\.\w+$/, '.jpg');
    return new File([compressedBlob], nextName, { type: 'image/jpeg', lastModified: Date.now() });
  } catch {
    return file;
  }
}
