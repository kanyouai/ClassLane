import { requireUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { StudentClassContentView } from "@/components/classes/student-class-content-view";
import { campusId } from "@/lib/campus-db";
import { visibleEnrollmentStatuses } from "@/lib/learner-scope";

export default async function StudentClassDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await requireUser(["STUDENT"]);
  const student = user.studentProfile;
  if (!student || student.status !== "ACTIVE") return <EmptyState title="Student access is unavailable" />;

  const { id } = await params;
  const { tab = "files" } = await searchParams;
  const classId = campusId(id);

  const enrollment = classId && await prisma.enrollment.findFirst({
    where: { classId, studentId: student.id, status: { in: [...visibleEnrollmentStatuses] } },
    include: { class: true },
  });
  if (!enrollment || !classId) return <EmptyState title="You're not enrolled in this class" />;

  return (
    <div>
      <PageHeader title={enrollment.class.name} />
      <StudentClassContentView classId={classId} studentId={student.id} actorId={user.id} tab={tab} />
    </div>
  );
}
