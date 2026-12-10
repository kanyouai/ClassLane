import { mkdir, readFile, unlink, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { del, get, head } from "@vercel/blob";

// On Vercel the filesystem is read-only/ephemeral, so uploads go to a private
// Vercel Blob store. Locally (no Blob env vars) we fall back to ./uploads.
export const UPLOAD_ROOT = path.join(process.cwd(), "uploads");
export const BLOB_PREFIX = "materials/";
export const MAX_UPLOAD_BYTES = 500 * 1024 * 1024;

export function isBlobEnabled() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

export function blobPathnameForClass(classId: number, fileName: string) {
  const ext = path.extname(fileName).slice(0, 20);
  return `${BLOB_PREFIX}${classId}/${crypto.randomUUID()}${ext}`;
}

export async function saveUploadedFile(file: File) {
  await mkdir(UPLOAD_ROOT, { recursive: true });

  const ext = path.extname(file.name).slice(0, 20);
  const storedName = `${crypto.randomUUID()}${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  await writeFile(path.join(UPLOAD_ROOT, storedName), buffer);

  return {
    filePath: storedName,
    fileName: file.name,
    mimeType: file.type || "application/octet-stream",
    sizeBytes: buffer.byteLength,
  };
}

/** Confirms a client-uploaded blob exists and belongs to the given class. */
export async function verifyUploadedBlob(pathname: string, classId: number) {
  if (!pathname.startsWith(`${BLOB_PREFIX}${classId}/`)) return null;
  try {
    return await head(pathname);
  } catch {
    return null;
  }
}

export function resolveUploadPath(filePath: string) {
  const resolved = path.resolve(UPLOAD_ROOT, filePath);
  if (!resolved.startsWith(path.resolve(UPLOAD_ROOT) + path.sep)) {
    throw new Error("Invalid file path.");
  }
  return resolved;
}

function isBlobPath(filePath: string) {
  return filePath.startsWith(BLOB_PREFIX);
}

export async function readUploadedFile(filePath: string): Promise<BodyInit | null> {
  if (isBlobPath(filePath)) {
    const result = await get(filePath, { access: "private" });
    return result?.statusCode === 200 ? result.stream : null;
  }
  try {
    return new Uint8Array(await readFile(resolveUploadPath(filePath)));
  } catch {
    return null;
  }
}

export async function deleteUploadedFile(filePath: string) {
  if (isBlobPath(filePath)) {
    await del(filePath);
  } else {
    await unlink(resolveUploadPath(filePath));
  }
}
