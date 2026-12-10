import Link from "next/link";
import { BarChart3 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/current-user";
import { campusDb, campusId } from "@/lib/campus-db";
import { formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

export default async function MarksPage({
  searchParams,
}: {
  searchParams: Promise<{ classId?: string }>;
}) {
  const user = await requireUser(["ADMIN"]);
  const { classId } = await searchParams;
  const id = campusId(classId);

  const [marks, classes] = await Promise.all([
    campusDb(user.id, (tx) => tx.mark.findMany({
      where: { classId: id ?? undefined, publishedAt: { not: null } },
      include: { class: true, student: { include: { user: true } } },
      orderBy: { createdAt: "desc" },
      take: 200,
    })),
    prisma.class.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <div>
      <PageHeader title="Marks & Rankings" description="All marks recorded across every class. Add marks from a class page." />

      <form className="mb-4 flex items-end gap-2 max-w-md">
        <div className="flex-1">
          <Select name="classId" defaultValue={classId ?? ""}>
            <option value="">All classes</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </Select>
        </div>
        <Button type="submit" variant="outline">Filter</Button>
      </form>

      {marks.length === 0 ? (
        <EmptyState icon={BarChart3} title="No marks recorded yet" />
      ) : (
        <Table>
          <THead><TR><TH>Student</TH><TH>Class</TH><TH>Title</TH><TH>Score</TH><TH>%</TH><TH>Date</TH></TR></THead>
          <TBody>
            {marks.map((m) => (
              <TR key={m.id}>
                <TD>{m.student.user.name}</TD>
                <TD><Link href={`/classes/${m.classId}?tab=ranking`} className="hover:underline">{m.class.name}</Link></TD>
                <TD>{m.title}</TD>
                <TD>{m.score}/{m.maxScore}</TD>
                <TD>{m.maxScore > 0 ? Math.round((m.score / m.maxScore) * 100) : 0}%</TD>
                <TD>{formatDate(m.createdAt)}</TD>
              </TR>
            ))}
          </TBody>
        </Table>
      )}
    </div>
  );
}
