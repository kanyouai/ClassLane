import { prisma } from "@/lib/prisma";
import { formatDateTime } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { TicketReplyForm } from "@/components/tickets/ticket-reply-form";
import { setTicketStatusAction, assignTicketAction } from "@/lib/actions/tickets";
import { LifeBuoy } from "lucide-react";

export async function TicketDetailView({
  ticketId,
  viewerId,
  viewerRole,
}: {
  ticketId: number;
  viewerId: number;
  viewerRole: string;
}) {
  const ticket = await prisma.supportTicket.findUnique({
    where: { id: ticketId },
    include: {
      createdBy: true,
      assignedTo: true,
      student: { select: { user: { select: { name: true } } } },
      class: true,
      replies: { include: { author: true }, orderBy: { createdAt: "asc" } },
    },
  });

  const isAdmin = viewerRole === "ADMIN";

  if (!ticket) return <EmptyState icon={LifeBuoy} title="Ticket not found" />;
  if (!isAdmin && ticket.createdById !== viewerId) {
    return <EmptyState icon={LifeBuoy} title="You don't have access to this ticket" />;
  }

  const admins = isAdmin
    ? await prisma.user.findMany({
        where: { role: "ADMIN", status: "ACTIVE" },
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      })
    : [];
  const hasActiveAssignee = ticket.assignedTo?.role === "ADMIN" && ticket.assignedTo.status === "ACTIVE";

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-4">
        <Card>
          <CardContent>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h2 className="text-base font-semibold">{ticket.subject}</h2>
              <Badge tone={statusTone(ticket.status)}>{ticket.status.replace("_", " ")}</Badge>
              <Badge tone="gray">{ticket.category.replace("_", " ")}</Badge>
            </div>
            <p className="text-xs text-muted">
              Opened by {ticket.createdBy.name} · {formatDateTime(ticket.createdAt)}
              {isAdmin && ticket.student && ` · Regarding ${ticket.student.user.name}`}
              {ticket.assignedTo && (hasActiveAssignee
                ? ` · Assigned to ${ticket.assignedTo.name}`
                : ` · Previously assigned to ${ticket.assignedTo.name}`)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-4">
            {ticket.replies.map((r) => (
              <div key={r.id} className="border-b border-border pb-3 last:border-0 last:pb-0">
                <div className="flex items-center gap-2 text-xs text-muted mb-1">
                  <span className="font-medium text-foreground">{r.author.name}</span>
                  <span>{formatDateTime(r.createdAt)}</span>
                </div>
                <p className="text-sm whitespace-pre-wrap">{r.message}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        {ticket.status !== "CLOSED" && (
          <Card>
            <CardContent>
              <h3 className="text-sm font-semibold mb-2">Add reply</h3>
              <TicketReplyForm ticketId={ticket.id} />
            </CardContent>
          </Card>
        )}
      </div>

      {isAdmin && (
        <Card>
          <CardContent className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold mb-2">Status</h3>
              <form
                action={async (formData) => {
                  "use server";
                  await setTicketStatusAction(undefined, formData);
                }}
                className="flex items-center gap-2"
              >
                <input type="hidden" name="id" value={ticket.id} />
                <select name="status" defaultValue={ticket.status} className="flex-1 h-9 rounded-lg border border-border bg-surface px-2 text-sm">
                  <option value="OPEN">Open</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="CLOSED">Closed</option>
                </select>
                <button className="text-sm text-primary hover:underline">Save</button>
              </form>
            </div>
            <div>
              <h3 className="text-sm font-semibold mb-2">Assign to administrator</h3>
              <form
                action={async (formData) => {
                  "use server";
                  await assignTicketAction(undefined, formData);
                }}
                className="flex items-center gap-2"
              >
                <input type="hidden" name="id" value={ticket.id} />
                <select aria-label="Assigned administrator" name="assignedToId" defaultValue={(hasActiveAssignee && ticket.assignedToId) || ""} className="flex-1 h-9 rounded-lg border border-border bg-surface px-2 text-sm">
                  <option value="">Unassigned</option>
                  {admins.map((admin) => (
                    <option key={admin.id} value={admin.id}>{admin.name}</option>
                  ))}
                </select>
                <button className="text-sm text-primary hover:underline">Save</button>
              </form>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
