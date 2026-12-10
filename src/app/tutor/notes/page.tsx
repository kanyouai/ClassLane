import Link from "next/link";
import { NotebookPen } from "lucide-react";
import { requireUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { formatDateTime } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export default async function TutorNotesPage() {
  const user = await requireUser(["TUTOR"]);
  const tutor = await prisma.tutor.findUnique({ where: { userId: user.id }, include: { classes: true } });
  const classIds = tutor?.classes.map((c) => c.id) ?? [];

  const notes = await prisma.note.findMany({
    where: { classId: { in: classIds } },
    include: { class: true, author: true, student: { include: { user: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div>
      <PageHeader title="Practice Notes" description="Notes shared across your classes. Add new notes from a class page." />
      {notes.length === 0 ? (
        <EmptyState icon={NotebookPen} title="No practice notes yet" />
      ) : (
        <div className="space-y-2">
          {notes.map((n) => (
            <Card key={n.id}>
              <CardContent>
                <div className="flex items-center justify-between">
                  <p className="font-medium text-sm">{n.title}</p>
                  <Link href={`/tutor/classes/${n.classId}?tab=notes`} className="text-xs text-primary hover:underline">{n.class.name}</Link>
                </div>
                <p className="text-xs text-muted mb-1">
                  {n.student ? `For ${n.student.user.name}` : "Whole class"} · {n.author.name} · {formatDateTime(n.createdAt)}
                </p>
                <p className="text-sm whitespace-pre-wrap">{n.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
