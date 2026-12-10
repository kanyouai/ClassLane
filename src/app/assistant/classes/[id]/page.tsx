import { requireUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { canManageClass, classCapabilities } from "@/lib/permissions";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { ClassDetailView } from "@/components/classes/class-detail-view";

export default async function AssistantClassDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await requireUser(["ASSISTANT"]);
  const { id } = await params;
  const { tab = "students" } = await searchParams;
  const classId = Number(id);

  const allowed = await canManageClass(user.id, "ASSISTANT", classId);
  if (!allowed) return <EmptyState title="You don't have access to this class" />;

  const cls = await prisma.class.findUnique({ where: { id: classId } });
  if (!cls) return <EmptyState title="Class not found" />;

  return (
    <div>
      <PageHeader title={cls.name} description={cls.subject} />
      <ClassDetailView
        classId={classId}
        tab={tab}
        basePath="/assistant/classes"
        capabilities={classCapabilities("ASSISTANT")}
        actorId={user.id}
      />
    </div>
  );
}
