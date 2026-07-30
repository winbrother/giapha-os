/**
 * Unified Storage Utility for S3-compatible / Supabase Storage
 */

export async function uploadToStorage(
  bucket: "avatars" | "gallery",
  fileName: string,
  file: File
): Promise<{ url: string | null; error: Error | null }> {
  try {
    const endpoint = `/api/storage/v1/object/${bucket}/${fileName}`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": file.type || "image/jpeg",
        "x-upsert": "true",
        "Cache-Control": "3600",
      },
      body: file,
    });

    if (response.ok) {
      const publicUrl = `/api/storage/v1/object/public/${bucket}/${fileName}?t=${Date.now()}`;
      return { url: publicUrl, error: null };
    }

    // Fallback: Use Data URL if storage endpoint returns non-OK status
    console.warn(
      `S3 storage endpoint (${endpoint}) returned ${response.status}. Falling back to Data URL encoding.`
    );
    const dataUrl = await fileToDataUrl(file);
    return { url: dataUrl, error: null };
  } catch (err) {
    console.warn(`S3 upload to ${bucket} failed, falling back to Data URL:`, err);
    try {
      const dataUrl = await fileToDataUrl(file);
      return { url: dataUrl, error: null };
    } catch (fallbackErr) {
      return { url: null, error: fallbackErr as Error };
    }
  }
}

export async function uploadAvatarImage(
  file: File,
  personId: string
): Promise<{ url: string | null; error: Error | null }> {
  if (!personId) {
    return { url: null, error: new Error("personId is required for avatar upload") };
  }
  const ext = file.name.includes(".")
    ? file.name.split(".").pop()?.toLowerCase() || "jpg"
    : "jpg";
  const fileName = `${personId}.${ext}`;
  return uploadToStorage("avatars", fileName, file);
}

export async function uploadGalleryImage(
  file: File,
  itemId?: string
): Promise<{ url: string | null; error: Error | null }> {
  const ext = file.name.includes(".")
    ? file.name.split(".").pop()?.toLowerCase() || "jpg"
    : "jpg";
  const fileName = itemId
    ? `${itemId}.${ext}`
    : `${Date.now()}_${Math.random().toString(36).substring(2, 9)}.${ext}`;
  return uploadToStorage("gallery", fileName, file);
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (e) => reject(e);
    reader.readAsDataURL(file);
  });
}
