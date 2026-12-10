"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/current-user";
import { reserveStudentCodes } from "@/lib/ids";
import { createStudentRecord, studentInviteSchema, studentTemporaryCredentials } from "@/lib/student-invites";
import type { ActionState } from "@/lib/actions/auth";

export async function createStudentAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const sessionUser = await getSessionUser();
  if (!sessionUser || sessionUser.role !== "ADMIN") return { error: "Not authorized." };

  const parsed = studentInviteSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    grade: formData.get("grade") || undefined,
    phone: formData.get("phone") || undefined,
    feeAmount: formData.get("feeAmount") || 0,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };

  const email = parsed.data.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return { error: "A user with that email already exists." };

  const { temporaryPassword: tempPassword, passwordHash } = await studentTemporaryCredentials();
  let studentCode: string;
  try {
    studentCode = await prisma.$transaction(async (tx) => {
      const [code] = await reserveStudentCodes(tx, 1);
      await createStudentRecord(tx, parsed.data, code, passwordHash);
      return code;
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: "A user with that email already exists." };
    }
    throw error;
  }

  revalidatePath("/students");
  return {
    success: `Created ${parsed.data.name} — Student ID ${studentCode}. Temporary password: ${tempPassword} (share this with the student; they'll be asked to change it on first login).`,
  };
}

const updateSchema = z.object({
  id: z.coerce.number(),
  grade: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  feeAmount: z.coerce.number().min(0),
  status: z.enum(["ACTIVE", "INACTIVE"]),
});

export async function updateStudentAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const sessionUser = await getSessionUser();
  if (!sessionUser || sessionUser.role !== "ADMIN") return { error: "Not authorized." };

  const parsed = updateSchema.safeParse({
    id: formData.get("id"),
    grade: formData.get("grade") || undefined,
    phone: formData.get("phone") || undefined,
    feeAmount: formData.get("feeAmount"),
    status: formData.get("status"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };

  const changed = await prisma.$transaction(async (tx) => {
    const previous = await tx.student.findUnique({
      where: { id: parsed.data.id }, select: { userId: true, status: true },
    });
    if (!previous) return false;
    await tx.student.update({
      where: { id: parsed.data.id },
      data: {
        grade: parsed.data.grade,
        phone: parsed.data.phone,
        feeAmount: parsed.data.feeAmount,
        status: parsed.data.status,
      },
    });
    if (previous.status !== parsed.data.status) {
      await tx.user.update({ where: { id: previous.userId }, data: { authVersion: { increment: 1 } } });
    }
    return true;
  });
  if (!changed) return { error: "Student not found." };

  revalidatePath("/students");
  revalidatePath(`/students/${parsed.data.id}`);
  return { success: "Student updated." };
}
