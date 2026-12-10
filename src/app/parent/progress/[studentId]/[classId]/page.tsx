import { requireUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { campusId } from "@/lib/campus-db";
import { linkedStudentWhere, visibleEnrollmentStatuses } from "@/lib/learner-scope";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { LearningHistory } from "@/components/campus/learning-history";
import { UpcomingSessions } from "@/components/campus/upcoming-sessions";

export default async function GuardianClassPage({ params }: {
  params: Promise<{ studentId: string; classId: string }>;
}) {
  const user = await requireUser(["PARENT"]);
  const ids = await params;
  const studentId = campusId(ids.studentId);
  const classId = campusId(ids.classId);
  if (!studentId || !classId) return <EmptyState title="You don’t have access to this class" />;
  const enrollment = await prisma.enrollment.findFirst({
    where: { classId, studentId, status: { in: [...visibleEnrollmentStatuses] }, student: linkedStudentWhere(user.id) },
    select: { class: { select: { name: true } }, student: { select: { user: { select: { name: true } } } } },
  });
  if (!enrollment) return <EmptyState title="You don’t have access to this class" />;
  return (
    <div>
      <PageHeader title={enrollment.class.name} description={enrollment.student.user.name} />
      <div className="grid gap-5 xl:grid-cols-2">
        <UpcomingSessions actorId={user.id} studentId={studentId} classId={classId} guardian reminders={user.lessonReminders} />
        <LearningHistory actorId={user.id} studentId={studentId} classId={classId} />
      </div>
    </div>
  );
}
