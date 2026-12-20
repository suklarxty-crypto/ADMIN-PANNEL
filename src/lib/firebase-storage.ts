import { getStorage } from "firebase-admin/storage";
import { getFirebaseApp } from "./firebase-admin";

export const DEFAULT_BUCKET =
  process.env.FIREBASE_STORAGE_BUCKET || "default";

export function isStorageConfigured(): boolean {
  return Boolean(
    process.env.FIREBASE_SERVICE_ACCOUNT_KEY && process.env.FIREBASE_STORAGE_BUCKET,
  );
}

export function getBucket() {
  const app = getFirebaseApp();
  const storage = getStorage(app);
  const bucket = storage.bucket(DEFAULT_BUCKET);
  return bucket;
}

export type StorageFile = {
  name: string;
  path: string;
  size: number;
  contentType: string;
  updatedAt: string;
  category: string;
};

function categorize(path: string): string {
  const segment = path.split("/").filter(Boolean)[0];
  if (!segment) return "root";
  if (["images", "img", "photos"].includes(segment.toLowerCase())) return "image";
  if (["videos", "video", "media"].includes(segment.toLowerCase())) return "video";
  if (["docs", "documents", "pdf"].includes(segment.toLowerCase())) return "document";
  if (["logs", "backups"].includes(segment.toLowerCase())) return "system";
  return segment.toLowerCase();
}

export async function listStorageFiles(
  prefix = "",
  limit = 200,
): Promise<{ files: StorageFile[]; totalSize: number; count: number }> {
  const bucket = getBucket();
  const [files] = await bucket.getFiles({ prefix: prefix || undefined });
  const trimmed = files.slice(0, limit);
  const mapped: StorageFile[] = trimmed.map((file) => ({
    name: file.name.split("/").pop() ?? file.name,
    path: file.name,
    size: Number(file.metadata.size ?? 0),
    contentType: file.metadata.contentType ?? "application/octet-stream",
    updatedAt:
      (file.metadata.updated as string | undefined) ?? new Date().toISOString(),
    category: categorize(file.name),
  }));
  const totalSize = mapped.reduce((sum, file) => sum + file.size, 0);
  return { files: mapped, totalSize, count: files.length };
}

export async function uploadStorageFile(
  path: string,
  content: Buffer,
  contentType: string,
  metadata: Record<string, string> = {},
) {
  const bucket = getBucket();
  const file = bucket.file(path);
  await file.save(content, {
    contentType,
    metadata: { metadata, cacheControl: "private, max-age=0, no-store" },
  });
  return { path: file.name, size: content.length };
}

export async function deleteStorageFile(path: string) {
  const bucket = getBucket();
  await bucket.file(path).delete();
  return { path, deleted: true };
}

export async function storageFileMetadata(path: string) {
  const bucket = getBucket();
  const [metadata] = await bucket.file(path).getMetadata();
  return {
    path,
    size: Number(metadata.size ?? 0),
    contentType: metadata.contentType ?? null,
    updatedAt: metadata.updated ?? null,
    metadata: metadata.metadata ?? {},
  };
}
