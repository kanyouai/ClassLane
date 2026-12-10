import Link from "next/link";
import { GraduationCap, Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { paymentStatus } from "@/lib/payments";
import { formatMoney } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Badge, statusTone } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/form";
import { requireUser } from "@/lib/current-user";

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireUser(["ADMIN"]);
  const { q } = await searchParams;

  const students = await prisma.student.findMany({
    where: q
      ? {
          OR: [
            { studentCode: { contains: q } },
            { user: { name: { contains: q } } },
            { user: { email: { contains: q } } },
          ],
        }
      : undefined,
    include: {
      user: true,
      enrollments: { include: { class: true } },
      payments: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <PageHeader
        title="Students"
        description="Every enrolled student, their classes, and payment status."
        actions={<>
          <ButtonLink href="/students/import" variant="outline">Import CSV</ButtonLink>
          <ButtonLink href="/students/new">Add Student</ButtonLink>
        </>}
      />

      <form className="mb-4 max-w-sm">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
          <Input name="q" defaultValue={q} placeholder="Search name, email, or student ID..." className="pl-9" />
        </div>
      </form>

      {students.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="No students yet"
          description="Add your first student to generate a student ID and login."
          action={<ButtonLink href="/students/new">Add Student</ButtonLink>}
        />
      ) : (
        <Table>
          <THead>
            <TR>
              <TH>Student</TH>
              <TH>Student ID</TH>
              <TH>Classes</TH>
              <TH>Balance</TH>
              <TH>Status</TH>
              <TH />
            </TR>
          </THead>
          <TBody>
            {students.map((s) => {
              const paid = s.payments.reduce((sum, p) => sum + p.amount, 0);
              const balance = s.feeAmount - paid;
              const status = paymentStatus(s.feeAmount, paid);
              return (
                <TR key={s.id}>
                  <TD>
                    <div className="font-medium">{s.user.name}</div>
                    <div className="text-xs text-muted">{s.user.email}</div>
                  </TD>
                  <TD className="font-mono text-xs">{s.studentCode}</TD>
                  <TD>{s.enrollments.map((e) => e.class.name).join(", ") || "—"}</TD>
                  <TD>{formatMoney(balance)}</TD>
                  <TD>
                    <Badge tone={statusTone(status)}>{status}</Badge>
                  </TD>
                  <TD>
                    <Link href={`/students/${s.id}`} className="text-primary text-sm hover:underline">
                      View
                    </Link>
                  </TD>
                </TR>
              );
            })}
          </TBody>
        </Table>
      )}
    </div>
  );
}
