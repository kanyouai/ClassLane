import { requireUser } from "@/lib/current-user";
import { PageHeader } from "@/components/ui/page-header";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { UpcomingSessions } from "@/components/campus/upcoming-sessions";
import { AttendanceFollowUp } from "@/components/campus/attendance-follow-up";

export default async function TutorDashboardPage() {
  const user = await requireUser(["TUTOR"]);
  return (
    <div className="max-w-4xl">
      <PageHeader title="Teaching" description={`Welcome, ${user.name}.`} />
      <div className="mb-6"><ButtonLink href="/tutor/classes">My classes</ButtonLink></div>
      {user.tutorProfile ? <div className="grid gap-6 lg:grid-cols-2">
        <UpcomingSessions actorId={user.id} tutorId={user.tutorProfile.id} />
        <AttendanceFollowUp actorId={user.id} tutorId={user.tutorProfile.id} />
      </div> :
        <EmptyState title="No tutor profile found" />}
    </div>
  );
}
