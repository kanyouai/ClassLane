"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSessionUser } from "@/lib/current-user";
import { canManageClass } from "@/lib/permissions";
import { campusDb, campusId } from "@/lib/campus-db";
import type { ActionState } from "@/lib/actions/auth";

const score = z.string().trim().min(1).transform(Number).pipe(z.number().finite().min(0));
const schema = z.object({
  title: z.string().trim().min(1, "Enter an assessment title.").max(100),
  score,
  maxScore: score.pipe(z.number().positive("Max score must be greater than zero.")),
});

export async function addMarkAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getSessionUser();
  const classId = campusId(String(formData.get("classId")));
  const studentId = campusId(String(formData.get("studentId")));
  const draftId = formData.has("draftId") ? campusId(String(formData.get("draftId"))) : undefined;
  if (!user || !classId || !studentId || draftId === null || !["ADMIN", "TUTOR"].includes(user.role) ||
      !await canManageClass(Number(user.id), user.role, classId)) return { error: "Assessment class not available." };

  const result = schema.safeParse({
    title: formData.get("title"), score: formData.get("score"), maxScore: formData.get("maxScore"),
  });
  if (!result.success) return { error: result.error.issues[0].message };
  if (result.data.score > result.data.maxScore) return { error: "Score cannot exceed max score." };

  const saved = await campusDb(Number(user.id), async (tx) => {
    const enrolled = await tx.enrollment.findFirst({
      where: { classId, studentId, status: "ACTIVE", student: { status: "ACTIVE", user: { status: "ACTIVE" } } },
      select: { id: true },
    });
    if (!enrolled) return false;
    if (draftId) {
      const updated = await tx.mark.updateMany({
        where: { id: draftId, classId, studentId, publishedAt: null }, data: result.data,
      });
      return updated.count === 1;
    }
    await tx.mark.create({ data: { ...result.data, classId, studentId, addedById: Number(user.id) } });
    return true;
  });
  if (!saved) return { error: "Choose an active enrolled student and an unpublished assessment." };
  revalidatePath(`/classes/${classId}`);
  revalidatePath(`/tutor/classes/${classId}`);
  return { success: "Draft saved." };
}

export async function publishMarkAction(id: number): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user || !["ADMIN", "TUTOR"].includes(user.role)) return { error: "Not authorized." };
  const published = await campusDb(Number(user.id), async (tx) => {
    const draft = await tx.mark.findFirst({
      where: { id, publishedAt: null },
      select: { title: true, classId: true, studentId: true, student: { select: { userId: true } } },
    });
    if (!draft) return false;
    const enrolled = await tx.enrollment.findFirst({
      where: {
        classId: draft.classId, studentId: draft.studentId, status: "ACTIVE",
        student: { status: "ACTIVE", user: { status: "ACTIVE" } },
      },
      select: { id: true },
    });
    if (!enrolled) return false;
    const update = await tx.mark.updateMany({ where: { id, publishedAt: null }, data: { publishedAt: new Date() } });
    if (!update.count) return false;
    await tx.notification.create({
      data: { userId: draft.student.userId, title: "Assessment result published", body: draft.title, link: "/student/marks" },
    });
    return draft.classId;
  });
  if (!published) return { error: "This draft is unavailable or the student is no longer enrolled." };
  revalidatePath(`/classes/${published}`);
  revalidatePath(`/tutor/classes/${published}`);
  return { success: "Result published." };
}

export async function deleteMarkAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getSessionUser();
  const id = campusId(String(formData.get("id")));
  if (!user || !id || !["ADMIN", "TUTOR"].includes(user.role)) return { error: "Not authorized." };
  const removed = await campusDb(Number(user.id), (tx) => tx.mark.deleteMany({ where: { id, publishedAt: null } }));
  if (!removed.count) return { error: "Draft not available." };
  revalidatePath("/", "layout");
  return { success: "Draft deleted." };
}
