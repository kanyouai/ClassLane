"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/current-user";
import type { ActionState } from "@/lib/actions/auth";
import { linkedStudentWhere } from "@/lib/learner-scope";

const CATEGORIES = ["GENERAL", "TECHNICAL", "BILLING", "ACADEMIC", "RECORDING_ISSUE", "OTHER"] as const;

const TICKET_BASE_PATH: Record<Exclude<Role, "SUPPORT">, string> = {
  ADMIN: "/tickets",
  TUTOR: "/tutor/support",
  ASSISTANT: "/assistant/support",
  STUDENT: "/student/support",
  PARENT: "/parent/support",
};

const createSchema = z.object({
  subject: z.string().trim().min(2, "Enter a subject."),
  category: z.enum(CATEGORIES),
  message: z.string().trim().min(2, "Describe the issue."),
  studentId: z.coerce.number().int().positive().max(2_147_483_647).optional(),
});

export async function createTicketAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const sessionUser = await getSessionUser();
  if (!sessionUser || sessionUser.role === "SUPPORT") return { error: "Not signed in." };

  const studentIdRaw = formData.get("studentId");
  const parsed = createSchema.safeParse({
    subject: formData.get("subject"),
    category: formData.get("category"),
    message: formData.get("message"),
    studentId: studentIdRaw ? studentIdRaw : undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  if (parsed.data.studentId && sessionUser.role !== "ADMIN") {
    const scope = sessionUser.role === "PARENT"
      ? linkedStudentWhere(Number(sessionUser.id))
      : { userId: Number(sessionUser.id) };
    if (!await prisma.student.findFirst({ where: { id: parsed.data.studentId, ...scope }, select: { id: true } })) {
      return { error: "Student is unavailable." };
    }
  }

  const ticket = await prisma.supportTicket.create({
    data: {
      subject: parsed.data.subject,
      category: parsed.data.category,
      studentId: parsed.data.studentId,
      createdById: Number(sessionUser.id),
      replies: { create: { authorId: Number(sessionUser.id), message: parsed.data.message } },
    },
  });

  revalidatePath("/", "layout");
  redirect(`${TICKET_BASE_PATH[sessionUser.role]}/${ticket.id}`);
}

const replySchema = z.object({
  ticketId: z.coerce.number(),
  message: z.string().trim().min(1, "Write a reply."),
});

export async function replyTicketAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const sessionUser = await getSessionUser();
  if (!sessionUser) return { error: "Not signed in." };

  const parsed = replySchema.safeParse({
    ticketId: formData.get("ticketId"),
    message: formData.get("message"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };

  const ticket = await prisma.supportTicket.findUnique({ where: { id: parsed.data.ticketId } });
  if (!ticket) return { error: "Ticket not found." };

  const isOwner = ticket.createdById === Number(sessionUser.id);
  const isAdmin = sessionUser.role === "ADMIN";
  if (!isOwner && !isAdmin) return { error: "Not authorized." };

  await prisma.ticketReply.create({
    data: { ticketId: parsed.data.ticketId, authorId: Number(sessionUser.id), message: parsed.data.message },
  });

  if (isAdmin && ticket.status === "OPEN") {
    await prisma.supportTicket.update({ where: { id: ticket.id }, data: { status: "IN_PROGRESS" } });
  }

  if (isAdmin && !isOwner) {
    await prisma.notification.create({
      data: {
        userId: ticket.createdById,
        title: "New reply on your ticket",
        body: ticket.subject,
        link: `/tickets/${ticket.id}`,
      },
    });
  }

  revalidatePath(`/tickets/${parsed.data.ticketId}`);
  return { success: "Reply sent." };
}

export async function setTicketStatusAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const sessionUser = await getSessionUser();
  if (!sessionUser || sessionUser.role !== "ADMIN") return { error: "Not authorized." };

  const id = Number(formData.get("id"));
  const status = String(formData.get("status"));
  if (!id || !["OPEN", "IN_PROGRESS", "CLOSED"].includes(status)) return { error: "Invalid input." };

  await prisma.supportTicket.update({
    where: { id },
    data: { status: status as "OPEN" | "IN_PROGRESS" | "CLOSED" },
  });

  revalidatePath("/", "layout");
  return { success: "Ticket updated." };
}

export async function assignTicketAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const sessionUser = await getSessionUser();
  if (!sessionUser || sessionUser.role !== "ADMIN") return { error: "Not authorized." };

  const positiveId = z.coerce.number().int().positive().max(2_147_483_647);
  const parsed = z.object({
    id: positiveId,
    assignedToId: z.union([z.literal(""), positiveId]),
  }).safeParse({ id: formData.get("id"), assignedToId: formData.get("assignedToId") });
  if (!parsed.success) return { error: "Invalid assignee." };

  const { id } = parsed.data;
  const assignedToId = parsed.data.assignedToId || null;
  if (assignedToId !== null) {
    const admin = await prisma.user.findUnique({
      where: { id: assignedToId, role: "ADMIN", status: "ACTIVE" },
      select: { id: true },
    });
    if (!admin) return { error: "Choose an active administrator." };
  }
  await prisma.supportTicket.update({
    where: { id },
    data: { assignedToId, status: "IN_PROGRESS" },
  });

  revalidatePath("/", "layout");
  return { success: "Ticket assigned." };
}
