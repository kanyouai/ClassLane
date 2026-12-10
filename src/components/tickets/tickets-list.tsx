import Link from "next/link";
import { LifeBuoy } from "lucide-react";
import { formatDateTime } from "@/lib/utils";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge, statusTone } from "@/components/ui/badge";

type TicketRow = {
  id: number;
  subject: string;
  category: string;
  status: string;
  createdAt: Date;
  createdBy: { name: string };
  assignedTo: { name: string } | null;
};

export function TicketsList({ tickets, detailBasePath }: { tickets: TicketRow[]; detailBasePath: string }) {
  if (tickets.length === 0) {
    return <EmptyState icon={LifeBuoy} title="No tickets here" />;
  }

  return (
    <Table>
      <THead><TR><TH>Subject</TH><TH>From</TH><TH>Category</TH><TH>Status</TH><TH>Assigned</TH><TH>Date</TH></TR></THead>
      <TBody>
        {tickets.map((t) => (
          <TR key={t.id}>
            <TD><Link href={`${detailBasePath}/${t.id}`} className="text-primary hover:underline">{t.subject}</Link></TD>
            <TD>{t.createdBy.name}</TD>
            <TD>{t.category.replace("_", " ")}</TD>
            <TD><Badge tone={statusTone(t.status)}>{t.status.replace("_", " ")}</Badge></TD>
            <TD>{t.assignedTo?.name ?? "—"}</TD>
            <TD>{formatDateTime(t.createdAt)}</TD>
          </TR>
        ))}
      </TBody>
    </Table>
  );
}
