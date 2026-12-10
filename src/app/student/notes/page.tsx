import { NotebookPen } from "lucide-react";
import { requireUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { formatDateTime } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export default async function StudentNotesPage() {
  const user = await requireUser(["STUDENT"]);
  const student = user.studentProfile;
  if (!student) return <EmptyState title="No student profile found" />;

  const enrollments = await prisma.enrollment.findMany({ where: { studentId: student.id } });
  const classIds = enrollments.map((e) => e.classId);

  const notes = await prisma.note.findMany({
    where: { classId: { in: classIds }, OR: [{ studentId: student.id }, { studentId: null }] },
    include: { class: true, author: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <PageHeader title="Practice Notes" description="Notes from your tutors for your classes." />
      {notes.length === 0 ? (
        <EmptyState icon={NotebookPen} title="No practice notes yet" />
      ) : (
        <div className="space-y-2">
          {notes.map((n) => (
            <Card key={n.id}>
              <CardContent>
                <div className="flex items-center justify-between">
                  <p className="font-medium text-sm">{n.title}</p>
                  <span className="text-xs text-muted">{n.class.name}</span>
                </div>
                <p className="text-xs text-muted mb-1">{n.author.name} · {formatDateTime(n.createdAt)}</p>
                <p className="text-sm whitespace-pre-wrap">{n.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
