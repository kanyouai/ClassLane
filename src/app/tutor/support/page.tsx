import { requireUser } from "@/lib/current-user";
import { PageHeader } from "@/components/ui/page-header";
import { MyTicketsView } from "@/components/tickets/my-tickets-view";

export default async function TutorSupportPage() {
  const user = await requireUser(["TUTOR"]);
  return (
    <div>
      <PageHeader title="Support" description="Get help from the ClassLane support team." />
      <MyTicketsView userId={user.id} basePath="/tutor/support" />
    </div>
  );
}
