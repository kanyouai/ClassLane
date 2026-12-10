import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { requireUser } from "@/lib/current-user";
import { campusDb } from "@/lib/campus-db";

export async function requireRoleShell(role: Role) {
  const user = await requireUser([role]);
  if (user.mustChangePassword) redirect("/change-password");

  const notifications = await campusDb(user.id, (tx) => tx.notification.findMany({
    where: { userId: user.id, OR: [{ sessionId: null }, { session: { is: { id: { gt: 0 } } } }] },
    orderBy: { createdAt: "desc" },
    take: 15,
  }));

  return { user, notifications };
}
