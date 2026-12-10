import Link from "next/link";
import { BookOpen } from "lucide-react";
import { requireUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { visibleEnrollmentStatuses } from "@/lib/learner-scope";

export default async function StudentClassesPage() {
  const user = await requireUser(["STUDENT"]);
  const student = user.studentProfile;
  if (!student || student.status !== "ACTIVE") return <EmptyState title="Student access is unavailable" />;

  const enrollments = await prisma.enrollment.findMany({
    where: { studentId: student.id, status: { in: [...visibleEnrollmentStatuses] } },
    include: { class: { include: { tutor: { include: { user: true } } } } },
  });

  return (
    <div>
      <PageHeader title="My Classes" />
      {enrollments.length === 0 ? (
        <EmptyState icon={BookOpen} title="Not enrolled in any class yet" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {enrollments.map((e) => (
            <Link key={e.id} href={`/student/classes/${e.classId}`}>
              <Card className="hover:border-primary/50 transition-colors h-full">
                <CardContent>
                  <p className="font-medium text-sm">{e.class.name}</p>
                  <p className="text-xs text-muted mt-0.5">{e.class.subject}</p>
                  <p className="text-xs text-muted mt-2">Tutor: {e.class.tutor?.user?.name ?? "Unassigned"}</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
