import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/page-header";
import { ClassDetailView } from "@/components/classes/class-detail-view";
import { classCapabilities } from "@/lib/permissions";
import { requireUser } from "@/lib/current-user";
import { campusId } from "@/lib/campus-db";

export default async function AdminClassDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string; session?: string }>;
}) {
  const user = await requireUser(["ADMIN"]);
  const { id } = await params;
  const { tab = "students", session } = await searchParams;
  const classId = campusId(id);
  if (!classId) notFound();

  const cls = await prisma.class.findUnique({ where: { id: classId }, include: { tutor: { include: { user: true } } } });
  if (!cls) notFound();

  return (
    <div>
      <PageHeader title={cls.name} description={`${cls.subject}${cls.tutor ? ` · Tutor: ${cls.tutor.user.name}` : ""}`} />
      <ClassDetailView classId={classId} tab={tab} basePath="/classes" capabilities={classCapabilities("ADMIN")} actorId={user.id} focusedSession={campusId(session)} />
    </div>
  );
}
