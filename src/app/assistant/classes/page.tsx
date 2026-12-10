import Link from "next/link";
import { BookOpen } from "lucide-react";
import { requireUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { assistantClassWhere } from "@/lib/permissions";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export default async function AssistantClassesPage() {
  const user = await requireUser(["ASSISTANT"]);
  const classes = await prisma.class.findMany({
    where: assistantClassWhere(user.id, user.assistantProfile?.subjects ?? []),
    include: { _count: { select: { enrollments: true, materials: true } } },
  });

  return (
    <div>
      <PageHeader title="Assigned Classes" description="Classes you help support." />
      {classes.length === 0 ? (
        <EmptyState icon={BookOpen} title="No classes assigned yet" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {classes.map((c) => (
            <Link key={c.id} href={`/assistant/classes/${c.id}`}>
              <Card className="hover:border-primary/50 transition-colors h-full">
                <CardContent>
                  <p className="font-medium text-sm">{c.name}</p>
                  <p className="text-xs text-muted mt-0.5">{c.subject}</p>
                  <div className="flex gap-4 mt-3 text-xs text-muted">
                    <span>{c._count.enrollments} students</span>
                    <span>{c._count.materials} materials</span>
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
