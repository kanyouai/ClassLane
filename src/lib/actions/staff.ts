"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/current-user";
import { generateTempPassword } from "@/lib/passwords";
import type { ActionState } from "@/lib/actions/auth";

const baseSchema = z.object({
  name: z.string().trim().min(2, "Enter a full name."),
  email: z.string().trim().email("Enter a valid email."),
  phone: z.string().trim().optional(),
});

const subjectsSchema = z.array(z.string().min(1));

async function readSubjects(formData: FormData, current: string[] = []) {
  const parsed = subjectsSchema.safeParse(formData.getAll("subjects"));
  if (!parsed.success) return null;

  const subjects = [...new Set(parsed.data)].sort();
  const additions = subjects.filter((subject) => !current.includes(subject));
  if (additions.length === 0) return subjects;

  const classes = await prisma.class.findMany({
    where: { subject: { in: additions } },
    distinct: ["subject"],
    select: { subject: true },
  });
  return classes.length === additions.length ? subjects : null;
}

async function createStaffUser(
  formData: FormData,
  role: "ADMIN" | "TUTOR" | "ASSISTANT" | "PARENT",
  extra?: { subject?: string }
): Promise<ActionState> {
  const sessionUser = await getSessionUser();
  if (!sessionUser || sessionUser.role !== "ADMIN") return { error: "Not authorized." };

  const parsed = baseSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };

  const email = parsed.data.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return { error: "A user with that email already exists." };

  const subjects = role === "ASSISTANT" ? await readSubjects(formData) : [];
  if (!subjects) return { error: "Choose subjects from the list." };

  const tempPassword = generateTempPassword();
  const passwordHash = await bcrypt.hash(tempPassword, 10);

  const { name, phone } = parsed.data;
  try {
    await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role,
        mustChangePassword: true,
        tutorProfile: role === "TUTOR" ? { create: { subject: extra?.subject, phone } } : undefined,
        assistantProfile: role === "ASSISTANT" ? { create: { phone, subjects } } : undefined,
      },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: "A user with that email already exists." };
    }
    throw error;
  }

  revalidatePath(role === "ADMIN" ? "/settings" : role === "PARENT" ? "/parents" : "/tutors");
  return {
    success: `Created ${parsed.data.name}. Temporary password: ${tempPassword} (share this with them; they'll be asked to change it on first login).`,
  };
}

export async function createTutorAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const subject = String(formData.get("subject") || "").trim() || undefined;
  return createStaffUser(formData, "TUTOR", { subject });
}

export async function createAssistantAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return createStaffUser(formData, "ASSISTANT");
}

export async function updateAssistantSubjectsAction(
  assistantId: number,
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const sessionUser = await getSessionUser();
  if (!sessionUser || sessionUser.role !== "ADMIN") return { error: "Not authorized." };

  const assistant = await prisma.assistant.findUnique({
    where: { id: assistantId },
    select: { subjects: true },
  });
  if (!assistant) return { error: "Assistant not found." };

  const subjects = await readSubjects(formData, assistant.subjects);
  if (!subjects) return { error: "Choose subjects from the list." };

  await prisma.assistant.update({
    where: { id: assistantId },
    data: { subjects, classes: { deleteMany: {} } },
  });
  revalidatePath("/tutors");
  return { success: "Assistant access updated." };
}

export async function createAdminAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return createStaffUser(formData, "ADMIN");
}

export async function createGuardianAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return createStaffUser(formData, "PARENT");
}
