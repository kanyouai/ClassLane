import Link from "next/link";
import { LifeBuoy } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatDateTime } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge, statusTone } from "@/components/ui/badge";
import { Select } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

export default async function AdminTicketsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;

  const tickets = await prisma.supportTicket.findMany({
    where: status ? { status: status as "OPEN" | "IN_PROGRESS" | "CLOSED" } : undefined,
    include: { createdBy: true, assignedTo: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <PageHeader title="Support Tickets" description="Review and respond to support requests." />

      <form className="mb-4 flex items-end gap-2 max-w-xs">
        <Select name="status" defaultValue={status ?? ""}>
          <option value="">All statuses</option>
          <option value="OPEN">Open</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="CLOSED">Closed</option>
        </Select>
        <Button type="submit" variant="outline">Filter</Button>
      </form>

      {tickets.length === 0 ? (
        <EmptyState icon={LifeBuoy} title="No tickets yet" />
      ) : (
        <Table>
          <THead><TR><TH>Subject</TH><TH>From</TH><TH>Category</TH><TH>Status</TH><TH>Assigned</TH><TH>Date</TH></TR></THead>
          <TBody>
            {tickets.map((t) => (
              <TR key={t.id}>
                <TD><Link href={`/tickets/${t.id}`} className="text-primary hover:underline">{t.subject}</Link></TD>
                <TD>{t.createdBy.name}</TD>
                <TD>{t.category.replace("_", " ")}</TD>
                <TD><Badge tone={statusTone(t.status)}>{t.status.replace("_", " ")}</Badge></TD>
                <TD>{t.assignedTo?.role === "ADMIN" && t.assignedTo.status === "ACTIVE" ? t.assignedTo.name : "Unassigned"}</TD>
                <TD>{formatDateTime(t.createdAt)}</TD>
              </TR>
            ))}
          </TBody>
        </Table>
      )}
    </div>
  );
}
