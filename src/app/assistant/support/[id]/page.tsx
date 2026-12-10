import { requireUser } from "@/lib/current-user";
import { PageHeader } from "@/components/ui/page-header";
import { TicketDetailView } from "@/components/tickets/ticket-detail-view";

export default async function AssistantTicketDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(["ASSISTANT"]);
  return (
    <div>
      <PageHeader title="Ticket" />
      <TicketDetailView ticketId={Number(id)} viewerId={user.id} viewerRole={user.role} />
    </div>
  );
}
