import { requireUser } from "@/lib/current-user";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { ButtonLink } from "@/components/ui/button";
import { UpcomingSessions } from "@/components/campus/upcoming-sessions";
import { LearningHistory } from "@/components/campus/learning-history";
import { LessonReminderPreference } from "@/components/campus/lesson-reminder-preference";

export default async function StudentDashboardPage() {
  const user = await requireUser(["STUDENT"]);
  const student = user.studentProfile;
  if (!student || student.status !== "ACTIVE") return <EmptyState title="Student access is unavailable" />;
  return (
    <div>
      <PageHeader title="Today" description={`Welcome, ${user.name}.`} />
      <div className="mb-5 flex flex-wrap gap-2">
        <ButtonLink href="/student/classes" variant="outline">My classes</ButtonLink>
        <ButtonLink href="/student/files" variant="outline">Class materials</ButtonLink>
      </div>
      <LessonReminderPreference enabled={user.lessonReminders} />
      <div className="grid gap-6 xl:grid-cols-2">
        <UpcomingSessions actorId={user.id} studentId={student.id} reminders={user.lessonReminders} />
        <LearningHistory actorId={user.id} studentId={student.id} />
      </div>
    </div>
  );
}
