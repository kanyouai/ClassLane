import { prisma } from "@/lib/prisma";
import { Tabs } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { LearningHistory } from "@/components/campus/learning-history";
import { visibleEnrollmentStatuses } from "@/lib/learner-scope";

export async function StudentClassContentView({ classId, studentId, actorId, tab }: {
  classId: number;
  studentId: number;
  actorId: number;
  tab: string;
}) {
  const base = `/student/classes/${classId}`;
  const active = tab === "marks" ? "progress" : ["recordings", "progress"].includes(tab) ? tab : "files";
  const materials = active === "progress" ? [] : await prisma.material.findMany({
    where: {
      classId, kind: active === "recordings" ? "RECORDING" : "FILE",
      class: { enrollments: { some: {
        studentId, status: { in: [...visibleEnrollmentStatuses] }, student: { userId: actorId, status: "ACTIVE" },
      } } },
    },
    orderBy: { createdAt: "desc" },
    select: { id: true, title: true, description: true },
  });
  return (
    <div>
      <Tabs items={[
        { key: "files", label: "Materials", href: base },
        { key: "recordings", label: "Recordings", href: `${base}?tab=recordings` },
        { key: "progress", label: "My progress", href: `${base}?tab=progress` },
      ]} active={active} />
      {active === "progress" ? <LearningHistory actorId={actorId} studentId={studentId} classId={classId} /> :
        !materials.length ? <EmptyState title={active === "recordings" ? "No recordings shared yet" : "No materials shared yet"} /> :
          <div className="space-y-2">{materials.map((material) => (
            <Card key={material.id}><CardContent>
              <a href={`/api/files/${material.id}`} className="font-medium text-primary hover:underline">{material.title}</a>
              {material.description && <p className="text-sm text-muted">{material.description}</p>}
            </CardContent></Card>
          ))}</div>}
    </div>
  );
}
