import { requireUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/form";
import { CreateStaffForm } from "@/components/staff/create-staff-form";
import { CampusActionForm } from "@/components/campus/action-form";
import { createGuardianAction } from "@/lib/actions/staff";
import { changeGuardianLinkAction } from "@/lib/actions/campus";

export default async function GuardiansPage() {
  await requireUser(["ADMIN"]);
  const [guardians, students] = await Promise.all([
    prisma.user.findMany({
      where: { role: "PARENT" },
      select: {
        id: true, name: true, email: true, status: true,
        parentLinks: { select: { studentId: true, student: { select: { user: { select: { name: true } } } } } },
      },
      orderBy: { name: "asc" },
    }),
    prisma.student.findMany({
      where: { status: "ACTIVE", user: { status: "ACTIVE" } },
      select: { id: true, studentCode: true, user: { select: { name: true } } },
      orderBy: { user: { name: "asc" } },
    }),
  ]);
  return (
    <div>
      <PageHeader title="Guardians" description="Invite guardians and manage access to linked students." />
      <div className="grid items-start gap-5 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          {!guardians.length && <EmptyState title="No guardians invited" />}
          {guardians.map((guardian) => {
            const linked = new Set(guardian.parentLinks.map(({ studentId }) => studentId));
            const available = students.filter(({ id }) => !linked.has(id));
            return (
              <Card key={guardian.id} role="region" aria-label={guardian.name}><CardContent className="space-y-3">
                <div>
                  <h2 className="font-semibold">{guardian.name}</h2>
                  <p className="break-all text-sm text-muted">{guardian.email} · {guardian.status === "ACTIVE" ? "Active" : "Suspended"}</p>
                </div>
                {guardian.parentLinks.map((link) => (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2" key={link.studentId}>
                    <span className="text-sm">{link.student.user.name}</span>
                    <CampusActionForm label={`Unlink ${link.student.user.name}`} variant="outline" action={changeGuardianLinkAction.bind(null, guardian.id, true)}>
                      <input type="hidden" name="studentId" value={link.studentId} />
                    </CampusActionForm>
                  </div>
                ))}
                {available.length > 0 && guardian.status === "ACTIVE" && (
                  <CampusActionForm label="Link student" action={changeGuardianLinkAction.bind(null, guardian.id, false)}>
                    <Select key={linked.size} name="studentId" aria-label={`Student to link to ${guardian.name}`} required defaultValue="">
                      <option disabled value="">Choose a student</option>
                      {available.map((student) => <option value={student.id} key={student.id}>{student.user.name} · {student.studentCode}</option>)}
                    </Select>
                  </CampusActionForm>
                )}
              </CardContent></Card>
            );
          })}
        </div>
        <Card><CardContent>
          <h2 className="mb-3 text-sm font-semibold">Invite a guardian</h2>
          <CreateStaffForm action={createGuardianAction} submitLabel="Invite guardian" hidePhone permalink="/parents" />
        </CardContent></Card>
      </div>
    </div>
  );
}
