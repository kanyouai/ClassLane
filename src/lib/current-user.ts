import { redirect } from "next/navigation";
import { cache } from "react";
import type { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ROLE_HOME } from "@/lib/roles";

const verifiedSession = cache(async () => {
  const session = await auth();
  if (!session?.user) return null;
  const user = await prisma.user.findUnique({
    where: { id: Number(session.user.id) },
    select: {
      id: true, role: true, status: true, authVersion: true, mustChangePassword: true,
      studentProfile: { select: { status: true } },
    },
  });
  if (!user || user.status !== "ACTIVE" || user.role === "SUPPORT" ||
      (user.role === "STUDENT" && user.studentProfile?.status !== "ACTIVE") ||
      user.role !== session.user.role || user.authVersion !== (session.user.authVersion ?? 0)) return null;
  return { ...session.user, mustChangePassword: user.mustChangePassword };
});

export async function getSessionUser() {
  const user = await verifiedSession();
  return user?.mustChangePassword ? null : user;
}

export const getPasswordSession = verifiedSession;

/** Full profile for the signed-in user, including role-specific linked records. */
export const getCurrentUser = cache(async () => {
  const sessionUser = await verifiedSession();
  if (!sessionUser) return null;

  return prisma.user.findUnique({
    where: { id: Number(sessionUser.id) },
    include: {
      studentProfile: true,
      tutorProfile: true,
      assistantProfile: true,
      parentLinks: { include: { student: { include: { user: true } } } },
    },
  });
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

/** Redirects to /login (no session) or the user's own home (wrong role). */
export async function requireUser(roles?: Role[]) {
  const sessionUser = await verifiedSession();
  if (!sessionUser) redirect("/login");
  if (sessionUser.mustChangePassword) redirect("/change-password");
  if (roles && !roles.includes(sessionUser.role)) {
    redirect(ROLE_HOME[sessionUser.role]);
  }
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
