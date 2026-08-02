/**
 * Storage Utility for S3-compatible (Garage S3 / MinIO / AWS S3) Storage.
 * Strictly uploads to S3 and returns errors on failure (No Base64 fallback).
 */

import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

// Explicit static environment variable access required by Vite compiler
const s3Endpoint = import.meta.env.VITE_S3_ENDPOINT;
const s3AccessKeyId = import.meta.env.VITE_S3_ACCESS_KEY_ID;
const s3SecretAccessKey = import.meta.env.VITE_S3_SECRET_ACCESS_KEY;
const s3Region = import.meta.env.VITE_S3_REGION || "garage";
const s3BucketAvatars = import.meta.env.VITE_S3_BUCKET_AVATARS || "giapha-avatars";
const s3BucketGallery = import.meta.env.VITE_S3_BUCKET_GALLERY || "giapha-gallery";
const s3PublicUrl = import.meta.env.VITE_S3_PUBLIC_URL || s3Endpoint;

// Initialize S3 client if credentials and endpoint are configured
let s3Client: S3Client | null = null;

if (s3Endpoint && s3AccessKeyId && s3SecretAccessKey) {
  s3Client = new S3Client({
    endpoint: s3Endpoint,
    region: s3Region,
    credentials: {
      accessKeyId: s3AccessKeyId,
      secretAccessKey: s3SecretAccessKey,
    },
    forcePathStyle: true, // Required for custom S3-compatible endpoints (Garage S3 / MinIO)
  });
}

export async function uploadToStorage(
  bucketType: "avatars" | "gallery",
  fileName: string,
  file: File
): Promise<{ url: string | null; error: Error | null }> {
  const bucketName = bucketType === "avatars" ? s3BucketAvatars : s3BucketGallery;

  if (!s3Client) {
    const errorMsg =
      "Cấu hình S3 chưa đầy đủ trong file .env (Thiếu VITE_S3_ENDPOINT, VITE_S3_ACCESS_KEY_ID, hoặc VITE_S3_SECRET_ACCESS_KEY).";
    console.error(`[Storage] ${errorMsg}`);
    return { url: null, error: new Error(errorMsg) };
  }

  try {
    const fileBuffer = new Uint8Array(await file.arrayBuffer());

    const command = new PutObjectCommand({
      Bucket: bucketName,
      Key: fileName,
      Body: fileBuffer,
      ContentType: file.type || "image/jpeg",
    });

    await s3Client.send(command);

    const baseUrl = s3PublicUrl?.replace(/\/$/, "");
    let publicUrl: string;

    if (baseUrl) {
      try {
        const urlObj = new URL(baseUrl.startsWith("http") ? baseUrl : `https://${baseUrl}`);
        const isIpOrLocalhost =
          /^(localhost|127\.0\.0\.1|0\.0\.0\.0)$/.test(urlObj.hostname) ||
          /^(\d{1,3}\.){3}\d{1,3}$/.test(urlObj.hostname);

        if (isIpOrLocalhost) {
          publicUrl = `${baseUrl}/${bucketName}/${fileName}`;
        } else {
          publicUrl = `${urlObj.protocol}//${bucketName}.${urlObj.host}/${fileName}`;
        }
      } catch {
        publicUrl = `${baseUrl}/${bucketName}/${fileName}`;
      }
    } else {
      publicUrl = `/${bucketName}/${fileName}`;
    }

    console.log(`[Storage] S3 Upload successful: ${publicUrl}`);
    return { url: publicUrl, error: null };
  } catch (err: any) {
    const errorMsg = err?.message || String(err);
    console.error(`[Storage] S3 upload to bucket '${bucketName}' failed:`, err);
    return {
      url: null,
      error: new Error(`Tải ảnh lên S3 (Bucket: ${bucketName}) thất bại: ${errorMsg}`),
    };
  }
}

export async function uploadAvatarImage(
  file: File,
  personId: string
): Promise<{ url: string | null; error: Error | null }> {
  if (!personId) {
    return { url: null, error: new Error("personId là bắt buộc để tải ảnh đại diện") };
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
