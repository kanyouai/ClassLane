import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { feeFilter, matchesFeeFilter, paymentStatus } from "@/lib/payments";

function csvEscape(value: string) {
  if (/[",\r\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

function safeText(value: string) {
  return /^[\t\r\n]|^\s*[=+\-@]/.test(value) ? "'" + value : value;
}

export async function GET(request: Request) {
  const sessionUser = await getSessionUser();
  if (!sessionUser || sessionUser.role !== "ADMIN") {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }
  const filter = feeFilter(new URL(request.url).searchParams.get("status"));

  const students = await prisma.student.findMany({
    include: { user: true, payments: true },
    orderBy: { studentCode: "asc" },
  });

  const rows = [["Student ID", "Name", "Email", "Fee", "Paid", "Balance", "Status"]];
  for (const s of students) {
    const paid = s.payments.reduce((sum, p) => sum + p.amount, 0);
    const balance = s.feeAmount - paid;
    const status = paymentStatus(s.feeAmount, paid);
    if (!matchesFeeFilter(filter, status)) continue;
    rows.push([
      safeText(s.studentCode),
      safeText(s.user.name),
      safeText(s.user.email),
      s.feeAmount.toFixed(2),
      paid.toFixed(2),
      balance.toFixed(2),
      status,
    ]);
  }

  const csv = rows.map((r) => r.map(csvEscape).join(",")).join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="payment-report.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
