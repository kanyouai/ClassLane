"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionState } from "@/lib/actions/auth";
import { campusDb, campusId } from "@/lib/campus-db";
import { getSessionUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { generateTempPassword } from "@/lib/passwords";

const attendanceStatus = z.enum(["PRESENT", "LATE", "ABSENT", "EXCUSED"]);

export async function saveAttendanceAction(sessionId: number, _state: ActionState, form: FormData): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user || (user.role !== "TUTOR" && user.role !== "ADMIN")) return { error: "Not authorized." };

  const entries = new Map<number, z.infer<typeof attendanceStatus>>();
  for (const [name, value] of form) {
    if (!name.startsWith("attendance:") || value === "") continue;
    const studentId = campusId(name.slice(11));
    const status = attendanceStatus.safeParse(value);
    if (!studentId || !status.success || entries.has(studentId)) return { error: "Invalid attendance entry." };
    entries.set(studentId, status.data);
  }
  if (!entries.size) return { error: "Choose an attendance status for at least one student." };

  const result = await campusDb(Number(user.id), async (tx) => {
    const session = await tx.classSession.findFirst({
      where: { id: sessionId, ...(user.role === "TUTOR" ? { class: { tutor: { userId: Number(user.id) } } } : {}) },
      select: { classId: true, startsAt: true, cancelledAt: true },
    });
    if (!session || session.cancelledAt) return { error: "Session not available for attendance." };
    if (session.startsAt > new Date()) return { error: "Attendance opens at the session start time." };

    const enrollmentCount = await tx.enrollment.count({
      where: {
        classId: session.classId, studentId: { in: [...entries.keys()] }, status: "ACTIVE",
        student: { status: "ACTIVE", user: { status: "ACTIVE" } },
      },
    });
    if (enrollmentCount !== entries.size) return { error: "Record attendance for active students in this class only." };

    const recordedById = Number(user.id);
    const before = await tx.attendance.findMany({
      where: { sessionId, studentId: { in: [...entries.keys()] } },
      select: { studentId: true, status: true },
    });
    const previous = new Map(before.map((item) => [item.studentId, item.status]));
    for (const [studentId, status] of [...entries].sort(([a], [b]) => a - b)) {
      if (previous.get(studentId) === status) continue;
      await tx.attendance.upsert({
        where: { sessionId_studentId: { sessionId, studentId } },
        create: { sessionId, classId: session.classId, studentId, status, recordedById },
        update: { status, recordedById, followedUpAt: null },
      });
    }
    return { success: "Attendance saved.", classId: session.classId };
  });
  if (result.classId) {
    revalidatePath(`/classes/${result.classId}`);
    revalidatePath(`/tutor/classes/${result.classId}`);
  }
  return result;
}

export async function markAttendanceFollowUp(sessionId: number, studentId: number): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user || !["ADMIN", "TUTOR"].includes(user.role)) return { error: "Not authorized." };
  const changed = await campusDb(Number(user.id), (tx) => tx.attendance.updateMany({
    where: { sessionId, studentId, status: "ABSENT", followedUpAt: null },
    data: { followedUpAt: new Date(), recordedById: Number(user.id) },
  }));
  if (!changed.count) return { error: "This attendance item is no longer available." };
  revalidatePath("/dashboard");
  revalidatePath("/tutor/dashboard");
  return { success: "Follow-up recorded." };
}

export async function changeGuardianLinkAction(
  guardianId: number, remove: boolean, _state: ActionState, form: FormData,
): Promise<ActionState> {
  const user = await getSessionUser();
  if (user?.role !== "ADMIN") return { error: "Not authorized." };
  const studentId = campusId(String(form.get("studentId") ?? ""));
  if (!studentId) return { error: "Choose a student." };

  const guardian = await prisma.user.findUnique({ where: { id: guardianId, role: "PARENT" }, select: { status: true } });
  if (!guardian) return { error: "Guardian not found." };
  const key = { parentUserId: guardianId, studentId };
  if (remove) {
    await prisma.parentStudent.deleteMany({ where: key });
  } else {
    const student = await prisma.student.findFirst({
      where: { id: studentId, status: "ACTIVE", user: { status: "ACTIVE" } }, select: { id: true },
    });
    if (!student || guardian.status !== "ACTIVE") return { error: "Choose an active guardian and student." };
    await prisma.parentStudent.upsert({ where: { parentUserId_studentId: key }, update: {}, create: key });
  }
  revalidatePath("/parents");
  return { success: remove ? "Guardian access removed." : "Guardian linked." };
}

export async function changeAccountStatusAction(
  id: number, _state: ActionState, form: FormData,
): Promise<ActionState> {
  const user = await getSessionUser();
  if (user?.role !== "ADMIN" || Number(user.id) === id) return { error: "Not authorized." };
  const status = z.enum(["ACTIVE", "INACTIVE"]).safeParse(form.get("status"));
  if (!status.success) return { error: "Invalid account status." };
  const change = await prisma.user.updateMany({
    where: { id, role: { in: ["ADMIN", "TUTOR", "STUDENT", "PARENT"] }, status: { not: status.data } },
    data: { status: status.data, authVersion: { increment: 1 } },
  });
  if (!change.count) return { error: "Account status is unchanged." };
  revalidatePath("/settings");
  return { success: "Account access updated." };
}

export async function resetCampusPasswordAction(id: number): Promise<ActionState> {
  const user = await getSessionUser();
  if (user?.role !== "ADMIN" || Number(user.id) === id) return { error: "Not authorized." };
  const temporaryPassword = generateTempPassword();
  const passwordHash = await bcrypt.hash(temporaryPassword, 12);
  const change = await prisma.user.updateMany({
    where: { id, role: { in: ["ADMIN", "TUTOR", "STUDENT", "PARENT"] }, status: "ACTIVE" },
    data: { passwordHash, mustChangePassword: true, authVersion: { increment: 1 } },
  });
  if (!change.count) return { error: "Choose an active account." };
  revalidatePath("/settings");
  return { success: `Temporary password: ${temporaryPassword}` };
}
