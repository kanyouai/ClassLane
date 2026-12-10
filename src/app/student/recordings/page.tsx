import { Video } from "lucide-react";
import { requireUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { formatDateTime } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { visibleEnrollmentStatuses } from "@/lib/learner-scope";

export default async function StudentRecordingsPage() {
  const user = await requireUser(["STUDENT"]);
  const student = user.studentProfile;
  if (!student || student.status !== "ACTIVE") return <EmptyState title="Student access is unavailable" />;

  const recordings = await prisma.material.findMany({
    where: { kind: "RECORDING", class: { enrollments: { some: { studentId: student.id, status: { in: [...visibleEnrollmentStatuses] } } } } },
    include: { class: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <PageHeader title="Recordings" description="Lesson recordings from your tutors." />
      {recordings.length === 0 ? (
        <EmptyState icon={Video} title="No recordings yet" />
      ) : (
        <div className="space-y-2">
          {recordings.map((m) => (
            <Card key={m.id}>
              <CardContent className="flex items-center justify-between">
                <div>
                  <a href={`/api/files/${m.id}`} target="_blank" rel="noreferrer" className="font-medium text-sm text-primary hover:underline">
                    {m.title}
                  </a>
                  <p className="text-xs text-muted mt-0.5">{m.class.name} · {formatDateTime(m.createdAt)}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
