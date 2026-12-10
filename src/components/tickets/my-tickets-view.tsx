import Link from "next/link";
import { LifeBuoy } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatDateTime } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge, statusTone } from "@/components/ui/badge";
import { NewTicketForm } from "@/components/tickets/new-ticket-form";

export async function MyTicketsView({
  userId,
  basePath,
  students,
}: {
  userId: number;
  basePath: string;
  students?: { id: number; name: string }[];
}) {
  const tickets = await prisma.supportTicket.findMany({
    where: { createdById: userId },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2">
        {tickets.length === 0 ? (
          <EmptyState icon={LifeBuoy} title="No support tickets yet" />
        ) : (
          <Table>
            <THead><TR><TH>Subject</TH><TH>Category</TH><TH>Status</TH><TH>Date</TH></TR></THead>
            <TBody>
              {tickets.map((t) => (
                <TR key={t.id}>
                  <TD><Link href={`${basePath}/${t.id}`} className="text-primary hover:underline">{t.subject}</Link></TD>
                  <TD>{t.category.replace("_", " ")}</TD>
                  <TD><Badge tone={statusTone(t.status)}>{t.status.replace("_", " ")}</Badge></TD>
                  <TD>{formatDateTime(t.createdAt)}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </div>
      <Card>
        <CardContent>
          <h3 className="text-sm font-semibold mb-3">Open a new ticket</h3>
          <NewTicketForm students={students} />
        </CardContent>
      </Card>
    </div>
  );
}
