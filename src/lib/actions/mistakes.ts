"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/current-user";
import { canManageClass } from "@/lib/permissions";
import type { ActionState } from "@/lib/actions/auth";

const schema = z.object({
  classId: z.coerce.number(),
  studentId: z.coerce.number(),
  topic: z.string().trim().min(1, "Enter a topic."),
  description: z.string().trim().min(1, "Describe the mistake."),
  severity: z.enum(["LOW", "MEDIUM", "HIGH"]),
});

export async function addMistakeAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const sessionUser = await getSessionUser();
  if (!sessionUser || !["ADMIN", "TUTOR", "ASSISTANT"].includes(sessionUser.role)) {
    return { error: "Not authorized." };
  }

  const parsed = schema.safeParse({
    classId: formData.get("classId"),
    studentId: formData.get("studentId"),
    topic: formData.get("topic"),
    description: formData.get("description"),
    severity: formData.get("severity"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };

  const allowed = await canManageClass(Number(sessionUser.id), sessionUser.role, parsed.data.classId);
  if (!allowed) return { error: "You don't have access to this class." };

  await prisma.mistake.create({
    data: { ...parsed.data, addedById: Number(sessionUser.id) },
  });

  revalidatePath("/", "layout");
  return { success: "Mistake recorded." };
}

export async function setMistakeStatusAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const sessionUser = await getSessionUser();
  if (!sessionUser || !["ADMIN", "TUTOR"].includes(sessionUser.role)) return { error: "Not authorized." };

  const id = Number(formData.get("id"));
  const status = String(formData.get("status"));
  if (!id || !["OPEN", "IMPROVING", "SOLVED"].includes(status)) return { error: "Invalid input." };

  const mistake = await prisma.mistake.findUnique({ where: { id } });
  if (!mistake) return { error: "Mistake not found." };

  const allowed = await canManageClass(Number(sessionUser.id), sessionUser.role, mistake.classId);
  if (!allowed) return { error: "Not authorized." };

  await prisma.mistake.update({
    where: { id },
    data: { status: status as "OPEN" | "IMPROVING" | "SOLVED" },
  });

  revalidatePath("/", "layout");
  return { success: "Status updated." };
}
