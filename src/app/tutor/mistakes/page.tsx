import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { requireUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge, statusTone } from "@/components/ui/badge";

export default async function TutorMistakesPage() {
  const user = await requireUser(["TUTOR"]);
  const tutor = await prisma.tutor.findUnique({ where: { userId: user.id }, include: { classes: true } });
  const classIds = tutor?.classes.map((c) => c.id) ?? [];

  const mistakes = await prisma.mistake.findMany({
    where: { classId: { in: classIds } },
    include: { class: true, student: { include: { user: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <div>
      <PageHeader title="Mistake Tracking" description="Weak areas across your classes. Add new entries from a class page." />
      {mistakes.length === 0 ? (
        <EmptyState icon={AlertTriangle} title="No mistakes tracked yet" />
      ) : (
        <Table>
          <THead><TR><TH>Student</TH><TH>Class</TH><TH>Topic</TH><TH>Severity</TH><TH>Status</TH><TH>Date</TH></TR></THead>
          <TBody>
            {mistakes.map((m) => (
              <TR key={m.id}>
                <TD>{m.student.user.name}</TD>
                <TD><Link href={`/tutor/classes/${m.classId}?tab=mistakes`} className="hover:underline">{m.class.name}</Link></TD>
                <TD>{m.topic}</TD>
                <TD><Badge tone={statusTone(m.severity)}>{m.severity}</Badge></TD>
                <TD><Badge tone={statusTone(m.status)}>{m.status}</Badge></TD>
                <TD>{formatDate(m.createdAt)}</TD>
              </TR>
            ))}
          </TBody>
        </Table>
      )}
    </div>
  );
}
