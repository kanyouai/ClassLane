"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/current-user";
import type { ActionState } from "@/lib/actions/auth";

const recordSchema = z.object({
  studentId: z.coerce.number(),
  amount: z.coerce.number().positive("Enter an amount greater than 0."),
  method: z.enum(["CASH", "TRANSFER", "CARD", "OTHER"]),
  note: z.string().trim().optional(),
});

export async function recordPaymentAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const sessionUser = await getSessionUser();
  if (!sessionUser || sessionUser.role !== "ADMIN") return { error: "Not authorized." };

  const parsed = recordSchema.safeParse({
    studentId: formData.get("studentId"),
    amount: formData.get("amount"),
    method: formData.get("method"),
    note: formData.get("note") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };

  const student = await prisma.student.findUnique({ where: { id: parsed.data.studentId } });
  if (!student) return { error: "Student not found." };

  await prisma.payment.create({
    data: {
      studentId: parsed.data.studentId,
      amount: parsed.data.amount,
      method: parsed.data.method,
      note: parsed.data.note,
      recordedById: Number(sessionUser.id),
    },
  });

  await prisma.notification.create({
    data: {
      userId: student.userId,
      title: "Payment recorded",
      body: `A payment of ${parsed.data.amount} was recorded to your account.`,
      link: "/student/dashboard",
    },
  });

  revalidatePath("/payments");
  revalidatePath(`/students/${parsed.data.studentId}`);
  revalidatePath("/dashboard");
  return { success: "Payment recorded." };
}
