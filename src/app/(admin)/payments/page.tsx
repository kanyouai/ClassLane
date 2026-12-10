import Link from "next/link";
import { Wallet, Download } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatMoney, formatDate } from "@/lib/utils";
import { feeFilter, matchesFeeFilter, paymentStatus } from "@/lib/payments";
import { requireUser } from "@/lib/current-user";
import { PageHeader } from "@/components/ui/page-header";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge, statusTone } from "@/components/ui/badge";
import { Select } from "@/components/ui/form";
import { Button, ButtonLink } from "@/components/ui/button";

export default async function PaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireUser(["ADMIN"]);
  const status = feeFilter((await searchParams).status);

  const students = await prisma.student.findMany({
    include: { user: true, payments: { orderBy: { paidAt: "desc" } } },
    orderBy: { studentCode: "asc" },
  });

  const rows = students
    .map((s) => {
      const paid = s.payments.reduce((sum, p) => sum + p.amount, 0);
      const balance = s.feeAmount - paid;
      const stat = paymentStatus(s.feeAmount, paid);
      const lastPayment = s.payments[0]?.paidAt ?? null;
      return { student: s, paid, balance, status: stat, lastPayment };
    })
    .filter((r) => matchesFeeFilter(status, r.status));
  const outstanding = rows.reduce((sum, row) => sum + Math.max(row.balance, 0), 0);

  return (
    <div>
      <PageHeader
        title="Fee records"
        description="Manual fee entries and balances."
        actions={
          <ButtonLink href={`/api/payments/export${status ? `?status=${status}` : ""}`} variant="outline">
            <Download className="h-4 w-4" /> Export CSV
          </ButtonLink>
        }
      />

      <form className="mb-4 flex items-end gap-2 max-w-xs">
        <Select aria-label="Fee status" name="status" defaultValue={status}>
          <option value="">All statuses</option>
          <option value="OUTSTANDING">Outstanding balances</option>
          <option value="PAID">Paid</option>
          <option value="PARTIAL">Partial</option>
          <option value="UNPAID">Unpaid</option>
        </Select>
        <Button type="submit" variant="outline">Filter</Button>
      </form>
      <p className="mb-4 text-sm text-muted">Outstanding in this view · {formatMoney(outstanding)}</p>

      {rows.length === 0 ? (
        <EmptyState icon={Wallet} title="No students match this filter" />
      ) : (
        <Table>
          <THead><TR><TH>Student</TH><TH>Fee</TH><TH>Paid</TH><TH>Remaining</TH><TH>Status</TH><TH>Last payment</TH><TH /></TR></THead>
          <TBody>
            {rows.map(({ student, paid, balance, status: stat, lastPayment }) => (
              <TR key={student.id}>
                <TD>{student.user.name}<div className="text-xs text-muted font-mono">{student.studentCode}</div></TD>
                <TD>{formatMoney(student.feeAmount)}</TD>
                <TD>{formatMoney(paid)}</TD>
                <TD>{formatMoney(balance)}</TD>
                <TD><Badge tone={statusTone(stat)}>{stat}</Badge></TD>
                <TD>{lastPayment ? formatDate(lastPayment) : "—"}</TD>
                <TD><Link href={`/students/${student.id}?tab=payments`} className="text-primary text-sm hover:underline">Manage</Link></TD>
              </TR>
            ))}
          </TBody>
        </Table>
      )}
    </div>
  );
}
