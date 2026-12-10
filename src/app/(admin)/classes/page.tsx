import Link from "next/link";
import { BookOpen } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/page-header";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { CreateClassForm } from "@/components/classes/create-class-form";
import { requireUser } from "@/lib/current-user";

export default async function ClassesPage() {
  await requireUser(["ADMIN"]);
  const [classes, tutors] = await Promise.all([
    prisma.class.findMany({
      include: { tutor: { include: { user: true } }, enrollments: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.tutor.findMany({ where: { user: { status: "ACTIVE", role: "TUTOR" } }, include: { user: true } }),
  ]);

  return (
    <div>
      <PageHeader title="Classes" description="Every class, its tutor, and enrollment count." />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {classes.length === 0 ? (
            <EmptyState icon={BookOpen} title="No classes yet" />
          ) : (
            <Table>
              <THead><TR><TH>Class</TH><TH>Subject</TH><TH>Tutor</TH><TH>Students</TH></TR></THead>
              <TBody>
                {classes.map((c) => (
                  <TR key={c.id}>
                    <TD><Link href={`/classes/${c.id}`} className="text-primary hover:underline">{c.name}</Link></TD>
                    <TD>{c.subject}</TD>
                    <TD>{c.tutor?.user?.name ?? "Unassigned"}</TD>
                    <TD>{c.enrollments.length}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </div>
        <Card>
          <CardContent>
            <h3 className="text-sm font-semibold mb-3">Create class</h3>
            <CreateClassForm tutors={tutors.map((t) => ({ id: t.id, name: t.user.name }))} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
