import { requireUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { linkedStudentWhere } from "@/lib/learner-scope";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { ButtonLink } from "@/components/ui/button";
import { UpcomingSessions } from "@/components/campus/upcoming-sessions";
import { LearningHistory } from "@/components/campus/learning-history";
import { LessonReminderPreference } from "@/components/campus/lesson-reminder-preference";
import { Card, CardContent } from "@/components/ui/card";

export default async function GuardianProgressPage() {
  const user = await requireUser(["PARENT"]);
  const students = await prisma.student.findMany({
    where: linkedStudentWhere(user.id), select: { id: true, user: { select: { name: true } } },
  });
  return (
    <div>
      <PageHeader title="Child progress" description="Upcoming lessons, attendance and published results for your linked children." />
      {students.length > 0 && <LessonReminderPreference enabled={user.lessonReminders} />}
      {!students.length ? <EmptyState title="No children linked" description="Contact your academy to request access." /> :
        <div className="space-y-4">
          {students.map((student) => (
            <Card key={student.id}>
              <CardContent className="space-y-4">
                <ButtonLink variant="outline" href={`/parent/progress/${student.id}`}>{student.user.name}</ButtonLink>
                <div className="grid gap-5 xl:grid-cols-2">
                  <UpcomingSessions actorId={user.id} studentId={student.id} guardian reminders={user.lessonReminders} limit={3} />
                  <LearningHistory actorId={user.id} studentId={student.id} limit={1} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>}
    </div>
  );
}
