"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/current-user";

export async function markNotificationRead(id: number) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) return;

  await prisma.notification.updateMany({
    where: { id, userId: Number(sessionUser.id) },
    data: { isRead: true },
  });
  revalidatePath("/", "layout");
}

export async function markAllNotificationsRead() {
  const sessionUser = await getSessionUser();
  if (!sessionUser) return;

  await prisma.notification.updateMany({
    where: { userId: Number(sessionUser.id), isRead: false },
    data: { isRead: true },
  });
  revalidatePath("/", "layout");
}
