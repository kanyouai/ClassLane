import bcrypt from "bcryptjs";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { generateTempPassword } from "@/lib/passwords";

export const studentInviteSchema = z.object({
  name: z.string().trim().min(2, "Enter the student's full name.").max(160),
  email: z.string().trim().email("Enter a valid email.").max(254).toLowerCase(),
  grade: z.string().trim().max(80).optional(),
  phone: z.string().trim().max(60).optional(),
  feeAmount: z.coerce.number().finite().min(0).default(0),
});

export type StudentInvite = z.infer<typeof studentInviteSchema>;

export async function studentTemporaryCredentials() {
  const temporaryPassword = generateTempPassword();
  const passwordHash = await bcrypt.hash(temporaryPassword, 10);
  return { temporaryPassword, passwordHash };
}

export async function createStudentRecord(
  tx: Prisma.TransactionClient, input: StudentInvite, studentCode: string, passwordHash: string,
) {
  return tx.user.create({
    data: {
      name: input.name, email: input.email, passwordHash, role: "STUDENT", mustChangePassword: true,
      studentProfile: {
        create: {
          studentCode, grade: input.grade || null, phone: input.phone || null, feeAmount: input.feeAmount,
        },
      },
    },
    select: { id: true },
  });
}
