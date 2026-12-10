import Link from "next/link";
import { BookOpen, AlertTriangle, FolderOpen, NotebookPen } from "lucide-react";
import { requireUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { assistantClassWhere } from "@/lib/permissions";
import { formatDateTime } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export default async function AssistantDashboardPage() {
  const user = await requireUser(["ASSISTANT"]);
  if (!user.assistantProfile) return <EmptyState title="No assistant profile found" />;

  const classScope = assistantClassWhere(user.id, user.assistantProfile.subjects);
  const [classCount, materialCount, openMistakes, noteCount, recentMaterials] = await Promise.all([
    prisma.class.count({ where: classScope }),
    prisma.material.count({ where: { class: classScope } }),
    prisma.mistake.count({ where: { class: classScope, status: { not: "SOLVED" } } }),
    prisma.note.count({ where: { class: classScope } }),
    prisma.material.findMany({
      where: { class: classScope },
      include: { class: true },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  return (
    <div>
      <PageHeader title={`Welcome, ${user.name}`} description="Your assigned classes." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <StatCard label="Assigned Classes" value={classCount} icon={BookOpen} tone="primary" />
        <StatCard label="Uploaded Materials" value={materialCount} icon={FolderOpen} tone="secondary" />
        <StatCard label="Open Mistake Drafts" value={openMistakes} icon={AlertTriangle} tone="warning" />
        <StatCard label="Practice Notes" value={noteCount} icon={NotebookPen} tone="success" />
      </div>
      <Card>
        <CardContent>
          <h3 className="text-sm font-semibold mb-3">Recent Uploads</h3>
          {recentMaterials.length === 0 ? (
            <EmptyState title="No uploads yet" />
          ) : (
            <div className="space-y-2">
              {recentMaterials.map((m) => (
                <div key={m.id} className="text-sm">
                  <Link href={`/assistant/classes/${m.classId}`} className="text-primary hover:underline">{m.title}</Link>
                  <p className="text-xs text-muted">{m.class.name} · {formatDateTime(m.createdAt)}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
