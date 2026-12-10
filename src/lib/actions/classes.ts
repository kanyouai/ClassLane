"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/current-user";
import { Prisma } from "@prisma/client";
import type { ActionState } from "@/lib/actions/auth";

const createSchema = z.object({
  name: z.string().trim().min(2, "Enter a class name."),
  subject: z.string().trim().min(1, "Enter a subject."),
  gradeLevel: z.string().trim().optional(),
  tutorId: z.coerce.number().int().positive().max(2_147_483_647).optional(),
});

export async function createClassAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const sessionUser = await getSessionUser();
  if (!sessionUser || sessionUser.role !== "ADMIN") return { error: "Not authorized." };

  const tutorIdRaw = formData.get("tutorId");
  const parsed = createSchema.safeParse({
    name: formData.get("name"),
    subject: formData.get("subject"),
    gradeLevel: formData.get("gradeLevel") || undefined,
    tutorId: tutorIdRaw ? tutorIdRaw : undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  if (parsed.data.tutorId && !await prisma.tutor.findFirst({
    where: { id: parsed.data.tutorId, user: { role: "TUTOR", status: "ACTIVE" } },
  })) return { error: "Choose an active tutor." };

  await prisma.class.create({
    data: {
      name: parsed.data.name,
      subject: parsed.data.subject,
      gradeLevel: parsed.data.gradeLevel,
      tutorId: parsed.data.tutorId,
    },
  });

  revalidatePath("/classes");
  return { success: "Class created." };
}

const enrollSchema = z.object({
  classId: z.coerce.number().int().positive().max(2_147_483_647),
  studentId: z.coerce.number().int().positive().max(2_147_483_647),
});

export async function enrollStudentAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const sessionUser = await getSessionUser();
  if (sessionUser?.role !== "ADMIN") return { error: "Not authorized." };

  const parsed = enrollSchema.safeParse({
    classId: formData.get("classId"),
    studentId: formData.get("studentId"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };

  const student = await prisma.student.findFirst({
    where: { id: parsed.data.studentId, status: "ACTIVE", user: { status: "ACTIVE" } },
    select: { id: true },
  });
  if (!student) return { error: "Choose an active student." };
  try {
    await prisma.enrollment.create({ data: parsed.data });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") return { error: "That student is already enrolled in this class." };
      if (error.code === "P2003") return { error: "Choose an existing class and student." };
    }
    throw error;
  }

  revalidatePath(`/classes/${parsed.data.classId}`);
  revalidatePath(`/students/${parsed.data.studentId}`);
  return { success: "Student enrolled." };
}

export async function setEnrollmentStatusAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const sessionUser = await getSessionUser();
  if (sessionUser?.role !== "ADMIN") return { error: "Not authorized." };

  const id = Number(formData.get("id"));
  const status = String(formData.get("status"));
  if (!id || !["ACTIVE", "COMPLETED", "WITHDRAWN"].includes(status)) return { error: "Invalid input." };

  const enrollment = await prisma.enrollment.update({
    where: { id },
    data: { status: status as "ACTIVE" | "COMPLETED" | "WITHDRAWN" },
  });

  revalidatePath(`/classes/${enrollment.classId}`);
  return { success: "Enrollment updated." };
}

const assignAssistantSchema = z.object({
  classId: z.coerce.number(),
  assistantId: z.coerce.number(),
});

export async function assignAssistantAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const sessionUser = await getSessionUser();
  if (!sessionUser || sessionUser.role !== "ADMIN") return { error: "Not authorized." };

  const parsed = assignAssistantSchema.safeParse({
    classId: formData.get("classId"),
    assistantId: formData.get("assistantId"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };

  const already = await prisma.classAssistant.findUnique({
    where: { classId_assistantId: { classId: parsed.data.classId, assistantId: parsed.data.assistantId } },
  });
  if (already) return { error: "That assistant is already assigned to this class." };

  await prisma.classAssistant.create({ data: parsed.data });
  revalidatePath(`/classes/${parsed.data.classId}`);
  return { success: "Assistant assigned." };
}
