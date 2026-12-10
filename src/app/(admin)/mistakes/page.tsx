import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge, statusTone } from "@/components/ui/badge";
import { Select } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

export default async function MistakesPage({
  searchParams,
}: {
  searchParams: Promise<{ classId?: string; severity?: string; status?: string }>;
}) {
  const { classId, severity, status } = await searchParams;

  const [mistakes, classes] = await Promise.all([
    prisma.mistake.findMany({
      where: {
        classId: classId ? Number(classId) : undefined,
        severity: (severity as "LOW" | "MEDIUM" | "HIGH") || undefined,
        status: (status as "OPEN" | "IMPROVING" | "SOLVED") || undefined,
      },
      include: { class: true, student: { include: { user: true } } },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    prisma.class.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <div>
      <PageHeader title="Mistake Tracking" description="Weak areas tracked across the whole school." />

      <form className="mb-4 flex flex-wrap items-end gap-2">
        <Select name="classId" defaultValue={classId ?? ""} className="max-w-40">
          <option value="">All classes</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </Select>
        <Select name="severity" defaultValue={severity ?? ""} className="max-w-32">
          <option value="">Any severity</option>
          <option value="LOW">Low</option>
          <option value="MEDIUM">Medium</option>
          <option value="HIGH">High</option>
        </Select>
        <Select name="status" defaultValue={status ?? ""} className="max-w-32">
          <option value="">Any status</option>
          <option value="OPEN">Open</option>
          <option value="IMPROVING">Improving</option>
          <option value="SOLVED">Solved</option>
        </Select>
        <Button type="submit" variant="outline">Filter</Button>
      </form>

      {mistakes.length === 0 ? (
        <EmptyState icon={AlertTriangle} title="No mistakes match this filter" />
      ) : (
        <Table>
          <THead><TR><TH>Student</TH><TH>Class</TH><TH>Topic</TH><TH>Severity</TH><TH>Status</TH><TH>Date</TH></TR></THead>
          <TBody>
            {mistakes.map((m) => (
              <TR key={m.id}>
                <TD>{m.student.user.name}</TD>
                <TD><Link href={`/classes/${m.classId}?tab=mistakes`} className="hover:underline">{m.class.name}</Link></TD>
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
