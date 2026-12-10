import { requireUser } from "@/lib/current-user";
import { PageHeader } from "@/components/ui/page-header";
import { TicketDetailView } from "@/components/tickets/ticket-detail-view";

export default async function AdminTicketDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(["ADMIN"]);

  return (
    <div>
      <PageHeader title="Ticket" />
      <TicketDetailView ticketId={Number(id)} viewerId={user.id} viewerRole={user.role} />
    </div>
  );
}
