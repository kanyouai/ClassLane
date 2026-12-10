import { requireUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { campusId } from "@/lib/campus-db";
import { linkedStudentWhere, visibleEnrollmentStatuses } from "@/lib/learner-scope";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { ButtonLink } from "@/components/ui/button";
import { LearningHistory } from "@/components/campus/learning-history";
import { UpcomingSessions } from "@/components/campus/upcoming-sessions";

export default async function GuardianChildPage({ params }: { params: Promise<{ studentId: string }> }) {
  const user = await requireUser(["PARENT"]);
  const id = campusId((await params).studentId);
  const student = id && await prisma.student.findFirst({
    where: { id, ...linkedStudentWhere(user.id) },
    select: {
      id: true,
      user: { select: { name: true } },
      enrollments: {
        where: { status: { in: [...visibleEnrollmentStatuses] } },
        select: { class: { select: { id: true, name: true } } },
      },
    },
  });
  if (!student) return <EmptyState title="You don’t have access to this student" />;
  return (
    <div>
      <PageHeader title={student.user.name} description="Attendance and published results" />
      <div className="mb-5 flex flex-wrap gap-2">
        {student.enrollments.map(({ class: cls }) => (
          <ButtonLink key={cls.id} variant="outline" href={`/parent/progress/${student.id}/${cls.id}`}>{cls.name}</ButtonLink>
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <UpcomingSessions actorId={user.id} studentId={student.id} guardian reminders={user.lessonReminders} />
        <LearningHistory actorId={user.id} studentId={student.id} />
      </div>
    </div>
  );
}
