import Link from "next/link";
import { FolderOpen } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatDateTime } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

export default async function MaterialsPage({
  searchParams,
}: {
  searchParams: Promise<{ classId?: string }>;
}) {
  const { classId } = await searchParams;

  const [materials, classes] = await Promise.all([
    prisma.material.findMany({
      where: classId ? { classId: Number(classId) } : undefined,
      include: { class: true, uploadedBy: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.class.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <div>
      <PageHeader title="Files & Recordings" description="Every file and recording uploaded across all classes." />

      <form className="mb-4 flex items-end gap-2 max-w-md">
        <div className="flex-1">
          <Select name="classId" defaultValue={classId ?? ""}>
            <option value="">All classes</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </Select>
        </div>
        <Button type="submit" variant="outline" size="md">Filter</Button>
      </form>

      {materials.length === 0 ? (
        <EmptyState icon={FolderOpen} title="No materials uploaded yet" />
      ) : (
        <Table>
          <THead><TR><TH>Title</TH><TH>Type</TH><TH>Class</TH><TH>Uploaded by</TH><TH>Date</TH></TR></THead>
          <TBody>
            {materials.map((m) => (
              <TR key={m.id}>
                <TD>
                  <a href={`/api/files/${m.id}`} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                    {m.title}
                  </a>
                </TD>
                <TD><Badge tone={m.kind === "RECORDING" ? "purple" : "blue"}>{m.kind}</Badge></TD>
                <TD><Link href={`/classes/${m.classId}`} className="hover:underline">{m.class.name}</Link></TD>
                <TD>{m.uploadedBy.name}</TD>
                <TD>{formatDateTime(m.createdAt)}</TD>
              </TR>
            ))}
          </TBody>
        </Table>
      )}
    </div>
  );
}
