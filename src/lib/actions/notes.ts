"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/current-user";
import { canManageClass } from "@/lib/permissions";
import type { ActionState } from "@/lib/actions/auth";

const schema = z.object({
  classId: z.coerce.number(),
  studentId: z.coerce.number().optional(),
  title: z.string().trim().min(1, "Enter a title."),
  body: z.string().trim().min(1, "Enter note content."),
});

export async function addNoteAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const sessionUser = await getSessionUser();
  if (!sessionUser || !["ADMIN", "TUTOR", "ASSISTANT"].includes(sessionUser.role)) {
    return { error: "Not authorized." };
  }

  const studentIdRaw = formData.get("studentId");
  const parsed = schema.safeParse({
    classId: formData.get("classId"),
    studentId: studentIdRaw ? studentIdRaw : undefined,
    title: formData.get("title"),
    body: formData.get("body"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };

  const allowed = await canManageClass(Number(sessionUser.id), sessionUser.role, parsed.data.classId);
  if (!allowed) return { error: "You don't have access to this class." };

  await prisma.note.create({
    data: { ...parsed.data, authorId: Number(sessionUser.id) },
  });

  revalidatePath("/", "layout");
  return { success: "Practice note added." };
}

export async function deleteNoteAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const sessionUser = await getSessionUser();
  if (!sessionUser) return { error: "Not authorized." };

  const id = Number(formData.get("id"));
  const note = await prisma.note.findUnique({ where: { id } });
  if (!note) return { error: "Note not found." };

  const allowed = await canManageClass(Number(sessionUser.id), sessionUser.role, note.classId);
  if (!allowed) return { error: "Not authorized." };

  await prisma.note.delete({ where: { id } });
  revalidatePath("/", "layout");
  return { success: "Deleted." };
}
