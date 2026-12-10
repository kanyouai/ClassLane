import { requireUser } from "@/lib/current-user";
import { PageHeader } from "@/components/ui/page-header";
import { ButtonLink } from "@/components/ui/button";
import { UpcomingSessions } from "@/components/campus/upcoming-sessions";
import { AttendanceFollowUp } from "@/components/campus/attendance-follow-up";

export default async function AdminDashboardPage() {
  const user = await requireUser(["ADMIN"]);
  return (
    <div className="max-w-4xl">
      <PageHeader title="Campus operations" description={`Welcome, ${user.name}.`} />
      <div className="mb-6 flex flex-wrap gap-2">
        <ButtonLink href="/classes">Manage classes</ButtonLink>
        <ButtonLink href="/students/new" variant="outline">Invite a student</ButtonLink>
        <ButtonLink href="/tutors" variant="outline">Invite a tutor</ButtonLink>
        <ButtonLink href="/parents" variant="outline">Manage guardians</ButtonLink>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <UpcomingSessions actorId={user.id} />
        <AttendanceFollowUp actorId={user.id} />
      </div>
    </div>
  );
}
