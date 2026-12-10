import { requireUser } from "@/lib/current-user";
import { PageHeader } from "@/components/ui/page-header";
import { MyTicketsView } from "@/components/tickets/my-tickets-view";

export default async function ParentSupportPage() {
  const user = await requireUser(["PARENT"]);
  const students = user.parentLinks.map((l) => ({ id: l.studentId, name: l.student.user.name }));

  return (
    <div>
      <PageHeader title="Support" description="Get help from the ClassLane support team." />
      <MyTicketsView userId={user.id} basePath="/parent/support" students={students} />
    </div>
  );
}
