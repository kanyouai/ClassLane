import Link from "next/link";
import { BookOpen } from "lucide-react";
import { requireUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export default async function TutorClassesPage() {
  const user = await requireUser(["TUTOR"]);
  const tutor = await prisma.tutor.findUnique({
    where: { userId: user.id },
    include: { classes: { include: { enrollments: true, materials: true } } },
  });

  return (
    <div>
      <PageHeader title="My Classes" description="Classes assigned to you." />
      {!tutor || tutor.classes.length === 0 ? (
        <EmptyState icon={BookOpen} title="No classes assigned yet" description="Ask an admin to assign you to a class." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tutor.classes.map((c) => (
            <Link key={c.id} href={`/tutor/classes/${c.id}`}>
              <Card className="hover:border-primary/50 transition-colors h-full">
                <CardContent>
                  <p className="font-medium text-sm">{c.name}</p>
                  <p className="text-xs text-muted mt-0.5">{c.subject}{c.gradeLevel ? ` · ${c.gradeLevel}` : ""}</p>
                  <div className="flex gap-4 mt-3 text-xs text-muted">
                    <span>{c.enrollments.length} students</span>
                    <span>{c.materials.length} materials</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
