import { prisma } from "@/lib/prisma";
import { assistantClassWhere } from "@/lib/permissions";
import { campusDb } from "@/lib/campus-db";
import { formatMoney } from "@/lib/utils";
import type { CurrentUser } from "@/lib/current-user";

const MAX_ROWS = 25;

function fmtMark(m: { title: string; score: number; maxScore: number }) {
  const pct = m.maxScore > 0 ? Math.round((m.score / m.maxScore) * 100) : 0;
  return `${m.title}: ${m.score}/${m.maxScore} (${pct}%)`;
}

async function studentSummary(actorId: number, studentId: number) {
  const [student, marks, mistakes, payments, enrollments] = await Promise.all([
    prisma.student.findUnique({ where: { id: studentId }, include: { user: true } }),
    campusDb(actorId, (tx) => tx.mark.findMany({
      where: { studentId, publishedAt: { not: null } },
      orderBy: { createdAt: "desc" },
      take: MAX_ROWS,
    })),
    prisma.mistake.findMany({
      where: { studentId },
      orderBy: { createdAt: "desc" },
      take: MAX_ROWS,
    }),
    prisma.payment.findMany({ where: { studentId } }),
    prisma.enrollment.findMany({
      where: { studentId },
      include: { class: true },
    }),
  ]);

  if (!student) return "Student not found.";

  const paid = payments.reduce((s, p) => s + p.amount, 0);
  const balance = student.feeAmount - paid;

  return [
    `Student: ${student.user.name} (${student.studentCode}), grade ${student.grade ?? "n/a"}`,
    `Classes: ${enrollments.map((e) => e.class.name).join(", ") || "none"}`,
    `Fee: ${formatMoney(student.feeAmount)}, paid: ${formatMoney(paid)}, balance: ${formatMoney(balance)}`,
    `Recent marks:\n${marks.map((m) => "- " + fmtMark(m)).join("\n") || "none"}`,
    `Open/active mistakes:\n${
      mistakes
        .filter((m) => m.status !== "SOLVED")
        .map((m) => `- [${m.severity}] ${m.topic}: ${m.description} (${m.status})`)
        .join("\n") || "none"
    }`,
  ].join("\n");
}

export async function buildAiContext(user: CurrentUser): Promise<string> {
  switch (user.role) {
    case "ADMIN": {
      const [studentCount, classCount, tutorCount, openTickets, payments, students, mistakes] =
        await Promise.all([
          prisma.student.count(),
          prisma.class.count(),
          prisma.tutor.count(),
          prisma.supportTicket.count({ where: { status: { not: "CLOSED" } } }),
          prisma.payment.findMany(),
          prisma.student.findMany({ include: { user: true } }),
          prisma.mistake.findMany({
            where: { status: { not: "SOLVED" } },
            include: { student: { include: { user: true } } },
            orderBy: { createdAt: "desc" },
            take: MAX_ROWS,
          }),
        ]);

      const totalFees = students.reduce((s, st) => s + st.feeAmount, 0);
      const totalPaid = payments.reduce((s, p) => s + p.amount, 0);

      return [
        "Scope: full platform (admin access).",
        `Students: ${studentCount}, Classes: ${classCount}, Tutors: ${tutorCount}, Open tickets: ${openTickets}`,
        `Total fees: ${formatMoney(totalFees)}, total collected: ${formatMoney(totalPaid)}, outstanding: ${formatMoney(totalFees - totalPaid)}`,
        `Students with an outstanding balance:\n${
          students
            .filter((st) => {
              const paid = payments.filter((p) => p.studentId === st.id).reduce((s, p) => s + p.amount, 0);
              return st.feeAmount - paid > 0;
            })
            .map((st) => `- ${st.user.name} (${st.studentCode})`)
            .join("\n") || "none"
        }`,
        `Recent open mistakes across the school:\n${
          mistakes
            .map((m) => `- ${m.student.user.name}: [${m.severity}] ${m.topic}`)
            .join("\n") || "none"
        }`,
      ].join("\n");
    }

    case "TUTOR": {
      const tutor = await prisma.tutor.findUnique({
        where: { userId: user.id },
        include: { classes: { include: { enrollments: { include: { student: { include: { user: true } } } } } } },
      });
      if (!tutor) return "No tutor profile found.";

      const classSummaries = await Promise.all(
        tutor.classes.map(async (c) => {
          const marks = await campusDb(user.id, (tx) => tx.mark.findMany({ where: { classId: c.id, publishedAt: { not: null } } }));
          const avg = marks.length
            ? Math.round(
                (marks.reduce((s, m) => s + (m.maxScore > 0 ? m.score / m.maxScore : 0), 0) / marks.length) * 100
              )
            : null;
          return `- ${c.name} (${c.subject}): ${c.enrollments.length} students, class average ${avg ?? "n/a"}%`;
        })
      );

      return [
        "Scope: your assigned classes only.",
        `Classes:\n${classSummaries.join("\n") || "none assigned"}`,
      ].join("\n");
    }

    case "ASSISTANT": {
      if (!user.assistantProfile) return "No assistant profile found.";
      const classes = await prisma.class.findMany({
        where: assistantClassWhere(user.id, user.assistantProfile.subjects),
        select: { name: true },
      });
      return [
        "Scope: your assigned classes/tasks only.",
        `Assigned classes: ${classes.map((c) => c.name).join(", ") || "none"}`,
      ].join("\n");
    }

    case "STUDENT": {
      if (!user.studentProfile) return "No student profile found.";
      return ["Scope: your own data only.", await studentSummary(user.id, user.studentProfile.id)].join("\n");
    }

    case "PARENT": {
      if (user.parentLinks.length === 0) return "No linked children yet.";
      const summaries = await Promise.all(
        user.parentLinks.map(async (link) => await studentSummary(user.id, link.studentId))
      );
      return [
        "Scope: your linked children only.",
        ...summaries.map((s, i) => `--- Child ${i + 1} ---\n${s}`),
      ].join("\n\n");
    }

    default:
      return "";
  }
}
