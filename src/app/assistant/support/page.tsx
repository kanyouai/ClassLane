import { requireUser } from "@/lib/current-user";
import { PageHeader } from "@/components/ui/page-header";
import { MyTicketsView } from "@/components/tickets/my-tickets-view";

export default async function AssistantSupportPage() {
  const user = await requireUser(["ASSISTANT"]);
  return (
    <div>
      <PageHeader title="Support" description="Get help from the ClassLane support team." />
      <MyTicketsView userId={user.id} basePath="/assistant/support" />
    </div>
  );
}
