"use server";

import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { z } from "zod";
import { signIn, signOut } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ROLE_HOME } from "@/lib/roles";
import { getPasswordSession } from "@/lib/current-user";

export type ActionState = { error?: string; success?: string } | undefined;

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");

  if (!email || !password) {
    return { error: "Email and password are required." };
  }

  try {
    await signIn("credentials", { email, password, redirect: false });
  } catch (err) {
    if (err instanceof AuthError) {
      return { error: "Invalid email or password." };
    }
    throw err;
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return { error: "Invalid email or password." };

  redirect(ROLE_HOME[user.role]);
}

export async function signOutAction() {
  await signOut({ redirectTo: "/login" });
}

export async function parentSignupAction(): Promise<ActionState> {
  return { error: "Contact your academy for a guardian invitation." };
}

export async function linkChildAction(): Promise<ActionState> {
  return { error: "Your academy manages guardian links." };
}
const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: z.string().min(8, "New password must be at least 8 characters."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "New passwords do not match.",
    path: ["confirmPassword"],
  });

export async function changePasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const sessionUser = await getPasswordSession();
  if (!sessionUser) redirect("/login");

  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the details." };
  }

  const user = await prisma.user.findUnique({ where: { id: Number(sessionUser.id) } });
  if (!user) redirect("/login");

  const valid = await bcrypt.compare(parsed.data.currentPassword, user.passwordHash);
  if (!valid) return { error: "Current password is incorrect." };

  const passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);
  const updated = await prisma.user.updateMany({
    where: { id: user.id, status: "ACTIVE", authVersion: sessionUser.authVersion ?? 0 },
    data: { passwordHash, mustChangePassword: false, authVersion: { increment: 1 } },
  });
  if (updated.count !== 1) redirect("/login");

  await signIn("credentials", { email: user.email, password: parsed.data.newPassword, redirect: false });
  if (user.mustChangePassword) redirect(ROLE_HOME[user.role]);

  return { success: "Password updated." };
}
