"use server";

import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionState } from "@/lib/actions/auth";
import { campusDb, campusId } from "@/lib/campus-db";
import { campusInstant, campusWallTime, campusWallTimestamp, formatSessionTime, validCampusTimeZone, WEEK_MS } from "@/lib/campus-time";
import { getSessionUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";

const sessionSchema = z.object({
  title: z.string().trim().min(1).max(100),
  startsAt: z.string(),
  endsAt: z.string(),
  location: z.string().trim().max(160),
});

type Window = { startsAt: Date; endsAt: Date };
const invalidTime = "Choose valid, unambiguous local times, with the end after the start.";

async function scheduleLock(tx: Prisma.TransactionClient) {
  await tx.$queryRaw`SELECT pg_advisory_xact_lock(166950, 1)::text AS locked`;
}

async function zoneWithin(tx: Prisma.TransactionClient) {
  return (await tx.campusSetting.findUnique({ where: { id: 1 }, select: { timeZone: true } }))?.timeZone ?? "UTC";
}

function sessionFields(form: FormData) {
  return sessionSchema.safeParse({
    title: form.get("title"),
    startsAt: form.get("startsAt"),
    endsAt: form.get("endsAt"),
    location: form.get("location") ?? "",
  });
}

function windowAt(starts: number, ends: number, zone: string): Window | null {
  const startsAt = campusInstant(starts, zone);
  const endsAt = campusInstant(ends, zone);
  return startsAt && endsAt && startsAt < endsAt ? { startsAt, endsAt } : null;
}

function overlaps(a: Window, b: Window) {
  return a.startsAt < b.endsAt && a.endsAt > b.startsAt;
}

async function conflict(
  tx: Prisma.TransactionClient, classId: number, tutorId: number | null,
  windows: Window[], skipIds: number[] = [],
): Promise<Window | null> {
  const sorted = [...windows].sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  if (sorted.some((slot, index) => index > 0 && overlaps(slot, sorted[index - 1]))) return sorted[0];

  const existing = await tx.classSession.findMany({
    where: {
      id: { notIn: skipIds },
      cancelledAt: null,
      startsAt: { lt: new Date(Math.max(...windows.map((slot) => slot.endsAt.getTime()))) },
      endsAt: { gt: sorted[0].startsAt },
      OR: [{ classId }, ...(tutorId === null ? [] : [{ class: { tutorId } }])],
    },
    select: { startsAt: true, endsAt: true },
    orderBy: { startsAt: "asc" },
  });
  return existing.find((slot) => windows.some((window) => overlaps(window, slot))) ?? null;
}

async function notifyScheduleChange(
  tx: Prisma.TransactionClient, classId: number, sessionId: number, count: number, cancelled: boolean,
) {
  const cls = await tx.class.findUniqueOrThrow({
    where: { id: classId },
    select: {
      tutor: { select: { userId: true, user: { select: { status: true } } } },
      enrollments: {
        where: { status: "ACTIVE", student: { status: "ACTIVE", user: { status: "ACTIVE" } } },
        select: {
          student: {
            select: { userId: true, parents: { where: { parent: { role: "PARENT", status: "ACTIVE" } }, select: { parentUserId: true } } },
          },
        },
      },
    },
  });
  const recipients = new Map<number, string>();
  if (cls.tutor?.user.status === "ACTIVE") recipients.set(cls.tutor.userId, `/tutor/classes/${classId}?tab=sessions&session=${sessionId}`);
  for (const { student } of cls.enrollments) {
    recipients.set(student.userId, "/student/dashboard");
    for (const guardian of student.parents) recipients.set(guardian.parentUserId, "/parent/progress");
  }
  await tx.notification.createMany({
    data: [...recipients].map(([userId, link]) => ({
      userId, sessionId, link,
      title: cancelled ? "Lesson cancelled" : "Lesson rescheduled",
      body: count === 1 ? "Open your timetable for details." : `${count} lessons changed. Open your timetable for details.`,
    })),
  });
}

function refreshSchedule(classId: number) {
  revalidatePath(`/classes/${classId}`);
  revalidatePath(`/tutor/classes/${classId}`);
  revalidatePath("/dashboard");
  revalidatePath("/tutor/dashboard");
  revalidatePath("/student/dashboard");
  revalidatePath("/parent/progress", "layout");
}

export async function createSessionAction(classId: number, _state: ActionState, form: FormData): Promise<ActionState> {
  const user = await getSessionUser();
  if (user?.role !== "ADMIN") return { error: "Not authorized." };
  const parsed = sessionFields(form);
  const repeat = z.coerce.number().int().min(1).max(52).safeParse(form.get("weeks") || 1);
  if (!campusId(classId) || !parsed.success || !repeat.success) {
    return { error: "Enter a title, valid start and end times, and between 1 and 52 weekly lessons." };
  }
  const firstStart = campusWallTimestamp(parsed.data.startsAt);
  const firstEnd = campusWallTimestamp(parsed.data.endsAt);
  if (firstStart === null || firstEnd === null || firstEnd <= firstStart) return { error: invalidTime };

  const result = await campusDb(Number(user.id), async (tx) => {
    await scheduleLock(tx);
    const cls = await tx.class.findFirst({ where: { id: classId, status: "ACTIVE" }, select: { tutorId: true } });
    if (!cls) return { error: "Choose an active class." };
    const zone = await zoneWithin(tx);
    const windows = Array.from({ length: repeat.data }, (_, i) => windowAt(firstStart + WEEK_MS * i, firstEnd + WEEK_MS * i, zone));
    if (!windows.every((window): window is Window => window !== null)) return { error: invalidTime };
    const taken = await conflict(tx, classId, cls.tutorId, windows);
    if (taken) return { error: `A class or tutor already has a lesson at ${formatSessionTime(taken.startsAt, zone)}.` };

    const seriesId = repeat.data > 1 ? randomUUID() : null;
    await tx.classSession.createMany({
      data: windows.map((window) => ({
        ...window, classId, seriesId, title: parsed.data.title, location: parsed.data.location || null,
      })),
    });
    return { success: repeat.data === 1 ? "Session scheduled." : `${repeat.data} weekly sessions scheduled.` };
  });
  if (result.success) refreshSchedule(classId);
  return result;
}

export async function changeSessionAction(
  sessionId: number, revision: number, _state: ActionState, form: FormData,
): Promise<ActionState> {
  const user = await getSessionUser();
  if (user?.role !== "ADMIN" || !campusId(sessionId)) return { error: "Not authorized." };
  const operation = z.enum(["reschedule", "cancel"]).safeParse(form.get("operation"));
  const scope = z.enum(["one", "following"]).safeParse(form.get("scope"));
  if (!operation.success || !scope.success) return { error: "Choose how to change the timetable." };
  const edit = operation.data === "reschedule" ? sessionFields(form) : null;
  if (edit && !edit.success) return { error: "Enter the lesson title, start and end." };

  const result = await campusDb(Number(user.id), async (tx) => {
    await scheduleLock(tx);
    const current = await tx.classSession.findUnique({
      where: { id: sessionId }, include: { class: { select: { tutorId: true, status: true } } },
    });
    const now = new Date();
    if (!current || current.class.status !== "ACTIVE" || current.cancelledAt || current.startsAt <= now ||
        current.revision !== revision) return { error: "This session can’t be changed. Refresh and check the timetable." };
    const related = scope.data === "following" && current.seriesId
      ? await tx.classSession.findMany({
          where: { seriesId: current.seriesId, classId: current.classId, cancelledAt: null, startsAt: { gte: current.startsAt } },
          orderBy: { startsAt: "asc" },
        })
      : [current];
    const ids = related.map(({ id }) => id);

    if (edit?.success) {
      const zone = await zoneWithin(tx);
      const starts = campusWallTimestamp(edit.data.startsAt);
      const ends = campusWallTimestamp(edit.data.endsAt);
      if (starts === null || ends === null || ends <= starts) return { error: invalidTime };
      const previousStart = campusWallTimestamp(campusWallTime(current.startsAt, zone))!;
      const previousEnd = campusWallTimestamp(campusWallTime(current.endsAt, zone))!;
      const windows = related.map((slot) => windowAt(
        campusWallTimestamp(campusWallTime(slot.startsAt, zone))! + starts - previousStart,
        campusWallTimestamp(campusWallTime(slot.endsAt, zone))! + ends - previousEnd,
        zone,
      ));
      if (!windows.every((window): window is Window => window !== null && window.startsAt > now)) {
        return { error: "Choose valid future local times, with the end after the start." };
      }
      const taken = await conflict(tx, current.classId, current.class.tutorId, windows, ids);
      if (taken) return { error: `A class or tutor already has a lesson at ${formatSessionTime(taken.startsAt, zone)}.` };
      for (const [index, id] of ids.entries()) {
        await tx.classSession.update({
          where: { id },
          data: { ...windows[index], title: edit.data.title, location: edit.data.location || null, revision: { increment: 1 } },
        });
      }
    } else {
      await tx.classSession.updateMany({ where: { id: { in: ids } }, data: { cancelledAt: now, revision: { increment: 1 } } });
    }
    const cancelled = operation.data === "cancel";
    await notifyScheduleChange(tx, current.classId, sessionId, ids.length, cancelled);
    return {
      classId: current.classId,
      success: ids.length === 1
        ? (cancelled ? "Session cancelled." : "Session rescheduled.")
        : `${ids.length} sessions ${cancelled ? "cancelled" : "rescheduled"}.`,
    };
  });
  if (result.classId) refreshSchedule(result.classId);
  return result;
}

export async function saveCampusTimeZone(_state: ActionState, form: FormData): Promise<ActionState> {
  const user = await getSessionUser();
  if (user?.role !== "ADMIN") return { error: "Not authorized." };
  const zone = String(form.get("timeZone") ?? "").trim();
  if (zone.length > 100 || !validCampusTimeZone(zone)) return { error: "Choose a valid time zone, such as Asia/Kuala_Lumpur." };
  await prisma.$transaction(async (tx) => {
    await scheduleLock(tx);
    await tx.campusSetting.upsert({ where: { id: 1 }, create: { timeZone: zone }, update: { timeZone: zone } });
  });
  revalidatePath("/settings");
  return { success: "Academy time zone saved." };
}

export async function setLessonReminders(_state: ActionState, form: FormData): Promise<ActionState> {
  const user = await getSessionUser();
  if (user?.role !== "STUDENT" && user?.role !== "PARENT") return { error: "Not authorized." };
  const enabled = form.get("enabled") === "true";
  await prisma.user.update({ where: { id: Number(user.id) }, data: { lessonReminders: enabled } });
  revalidatePath(user.role === "PARENT" ? "/parent/progress" : "/student/dashboard");
  return { success: enabled ? "In-app reminders enabled." : "In-app reminders turned off." };
}
