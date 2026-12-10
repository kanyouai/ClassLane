import type { Prisma } from "@prisma/client";

export function linkedStudentWhere(guardianId: number): Prisma.StudentWhereInput {
  return { status: "ACTIVE", user: { status: "ACTIVE" }, parents: { some: { parentUserId: guardianId } } };
}

export const visibleEnrollmentStatuses = ["ACTIVE", "COMPLETED"] as const;
