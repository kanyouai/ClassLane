import Link from "next/link";
import { BarChart3 } from "lucide-react";
import { requireUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { campusDb } from "@/lib/campus-db";
import { formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";

export default async function TutorMarksPage() {
  const user = await requireUser(["TUTOR"]);
  const tutor = await prisma.tutor.findUnique({ where: { userId: user.id }, include: { classes: true } });
  const classIds = tutor?.classes.map((c) => c.id) ?? [];

  const marks = await campusDb(user.id, (tx) => tx.mark.findMany({
    where: { classId: { in: classIds } },
    include: { class: true, student: { include: { user: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  }));

  return (
    <div>
      <PageHeader title="Assessment results" description="Review drafts and publish results from a class page." />
      {marks.length === 0 ? (
        <EmptyState icon={BarChart3} title="No marks recorded yet" />
      ) : (
        <Table>
          <THead><TR><TH>Student</TH><TH>Class</TH><TH>Title</TH><TH>Score</TH><TH>Status</TH><TH>Date</TH></TR></THead>
          <TBody>
            {marks.map((m) => (
              <TR key={m.id}>
                <TD>{m.student.user.name}</TD>
                <TD><Link href={`/tutor/classes/${m.classId}?tab=marks`} className="hover:underline">{m.class.name}</Link></TD>
                <TD>{m.title}</TD>
                <TD>{m.score}/{m.maxScore}</TD>
                <TD>{m.publishedAt ? "Published" : "Draft"}</TD>
                <TD>{formatDate(m.createdAt)}</TD>
              </TR>
            ))}
          </TBody>
        </Table>
      )}
    </div>
  );
}
