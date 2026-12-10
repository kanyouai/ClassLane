import type { Prisma, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export function assistantClassWhere(userId: number, subjects: string[]): Prisma.ClassWhereInput {
  return {
    OR: [
      { subject: { in: subjects } },
      { assistants: { some: { assistant: { userId } } } },
    ],
  };
}

export async function canManageClass(sessionUserId: number, role: Role, classId: number): Promise<boolean> {
  if (!Number.isInteger(classId) || classId < 1 || classId > 2_147_483_647) return false;
  if (role === "ADMIN") return true;

  if (role === "TUTOR") {
    const tutor = await prisma.tutor.findUnique({ where: { userId: sessionUserId } });
    if (!tutor) return false;
    const cls = await prisma.class.findUnique({ where: { id: classId } });
    return cls?.tutorId === tutor.id;
  }

  if (role === "ASSISTANT") {
    const assistant = await prisma.assistant.findUnique({
      where: { userId: sessionUserId },
      select: { subjects: true },
    });
    if (!assistant) return false;
    const cls = await prisma.class.findFirst({
      where: { id: classId, ...assistantClassWhere(sessionUserId, assistant.subjects) },
      select: { id: true },
    });
    return cls !== null;
  }

  return false;
}

export type ClassCapabilities = {
  canUploadMaterial: boolean;
  canDeleteMaterial: boolean;
  canAddMark: boolean;
  canDeleteMark: boolean;
  canAddMistake: boolean;
  canSetMistakeStatus: boolean;
  canAddNote: boolean;
  canDeleteNote: boolean;
  canEnroll: boolean;
};

export function classCapabilities(role: Role): ClassCapabilities {
  const isAdminOrTutor = role === "ADMIN" || role === "TUTOR";
  const isStaff = isAdminOrTutor || role === "ASSISTANT";
  return {
    canUploadMaterial: isStaff,
    canDeleteMaterial: isStaff,
    canAddMark: isAdminOrTutor,
    canDeleteMark: isAdminOrTutor,
    canAddMistake: isStaff,
    canSetMistakeStatus: isAdminOrTutor,
    canAddNote: isStaff,
    canDeleteNote: isStaff,
    canEnroll: role === "ADMIN",
  };
}

/** Broader than canManageClass — also allows read-only access for students/parents. */
export async function canViewClass(sessionUserId: number, role: Role, classId: number): Promise<boolean> {
  if (role === "ADMIN" || role === "TUTOR" || role === "ASSISTANT") {
    return canManageClass(sessionUserId, role, classId);
  }

  if (role === "STUDENT") {
    const enrollment = await prisma.enrollment.findFirst({
      where: { classId, status: { in: ["ACTIVE", "COMPLETED"] }, student: { userId: sessionUserId, status: "ACTIVE" } },
    });
    return !!enrollment;
  }

  return false;
}
