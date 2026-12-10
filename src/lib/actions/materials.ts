"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/current-user";
import { canManageClass } from "@/lib/permissions";
import { saveUploadedFile, deleteUploadedFile, isBlobEnabled, verifyUploadedBlob } from "@/lib/storage";
import type { ActionState } from "@/lib/actions/auth";

export async function uploadMaterialAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const sessionUser = await getSessionUser();
  if (!sessionUser || !["ADMIN", "TUTOR", "ASSISTANT"].includes(sessionUser.role)) {
    return { error: "Not authorized." };
  }

  const classId = Number(formData.get("classId"));
  const kind = String(formData.get("kind") || "FILE");
  const title = String(formData.get("title") || "").trim();
  const description = String(formData.get("description") || "").trim() || undefined;
  const file = formData.get("file");
  const blobPathname = String(formData.get("blobPathname") || "");

  if (!classId || !title) return { error: "Title and class are required." };
  if (!["FILE", "RECORDING"].includes(kind)) return { error: "Invalid material type." };

  const allowed = await canManageClass(Number(sessionUser.id), sessionUser.role, classId);
  if (!allowed) return { error: "You don't have access to this class." };

  let saved;
  if (blobPathname) {
    // The browser already uploaded the file to Vercel Blob; verify and record it.
    const blob = await verifyUploadedBlob(blobPathname, classId);
    if (!blob) return { error: "Upload not found. Please try again." };
    saved = {
      filePath: blob.pathname,
      fileName: String(formData.get("fileName") || "").trim() || blob.pathname.split("/").pop()!,
      mimeType: blob.contentType || "application/octet-stream",
      sizeBytes: blob.size,
    };
  } else {
    if (isBlobEnabled()) return { error: "Choose a file to upload." };
    if (!(file instanceof File) || file.size === 0) return { error: "Choose a file to upload." };
    saved = await saveUploadedFile(file);
  }

  await prisma.material.create({
    data: {
      classId,
      kind: kind as "FILE" | "RECORDING",
      title,
      description,
      uploadedById: Number(sessionUser.id),
      ...saved,
    },
  });

  revalidatePath("/", "layout");
  return { success: `${kind === "RECORDING" ? "Recording" : "File"} uploaded.` };
}

export async function deleteMaterialAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const sessionUser = await getSessionUser();
  if (!sessionUser) return { error: "Not authorized." };

  const id = Number(formData.get("id"));
  const material = await prisma.material.findUnique({ where: { id } });
  if (!material) return { error: "Material not found." };

  const allowed = await canManageClass(Number(sessionUser.id), sessionUser.role, material.classId);
  if (!allowed) return { error: "Not authorized." };

  await prisma.material.delete({ where: { id } });
  try {
    await deleteUploadedFile(material.filePath);
  } catch {
    // best-effort cleanup
  }

  revalidatePath("/", "layout");
  return { success: "Deleted." };
}
