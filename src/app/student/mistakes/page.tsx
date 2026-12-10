import { AlertTriangle } from "lucide-react";
import { requireUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge, statusTone } from "@/components/ui/badge";

export default async function StudentMistakesPage() {
  const user = await requireUser(["STUDENT"]);
  const student = user.studentProfile;
  if (!student) return <EmptyState title="No student profile found" />;

  const mistakes = await prisma.mistake.findMany({
    where: { studentId: student.id },
    include: { class: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <PageHeader title="My Mistakes" description="Weak areas your tutors are helping you improve." />
      {mistakes.length === 0 ? (
        <EmptyState icon={AlertTriangle} title="No mistakes tracked — great job!" />
      ) : (
        <Table>
          <THead><TR><TH>Class</TH><TH>Topic</TH><TH>Severity</TH><TH>Status</TH><TH>Date</TH></TR></THead>
          <TBody>
            {mistakes.map((m) => (
              <TR key={m.id}>
                <TD>{m.class.name}</TD>
                <TD>{m.topic}<div className="text-xs text-muted">{m.description}</div></TD>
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
