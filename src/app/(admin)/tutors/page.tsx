import { Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/current-user";
import { PageHeader } from "@/components/ui/page-header";
import { Tabs } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { ButtonLink } from "@/components/ui/button";
import { CreateStaffForm } from "@/components/staff/create-staff-form";
import { EditAssistantAccessForm } from "@/components/staff/edit-assistant-access-form";
import { createTutorAction, createAssistantAction, updateAssistantSubjectsAction } from "@/lib/actions/staff";

const assistantsPath = "/tutors?tab=assistants";

export default async function TutorsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; assistant?: string }>;
}) {
  await requireUser(["ADMIN"]);
  const params = await searchParams;
  const tab = params.tab === "assistants" ? "assistants" : "tutors";

  const tabs = [
    { key: "tutors", label: "Tutors", href: "/tutors" },
    { key: "assistants", label: "Assistants", href: assistantsPath },
  ];

  return (
    <div>
      <PageHeader title={tab === "assistants" ? "Assistants" : "Tutors"} description={tab === "assistants" ? "Manage existing assistant access." : "Invite tutors and review their class assignments."} />
      {tab === "assistants" && <Tabs items={tabs} active={tab} />}

      {tab === "tutors" && <TutorsTab />}
      {tab === "assistants" && <AssistantsTab editingId={Number(params.assistant)} />}
    </div>
  );
}

async function TutorsTab() {
  const tutors = await prisma.tutor.findMany({ include: { user: true, classes: true }, orderBy: { id: "asc" } });
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2">
        {tutors.length === 0 ? (
          <EmptyState icon={Users} title="No tutors yet" />
        ) : (
          <Table>
            <THead><TR><TH>Name</TH><TH>Email</TH><TH>Subject</TH><TH>Classes</TH></TR></THead>
            <TBody>
              {tutors.map((t) => (
                <TR key={t.id}>
                  <TD>{t.user.name}</TD>
                  <TD>{t.user.email}</TD>
                  <TD>{t.subject ?? "—"}</TD>
                  <TD>{t.classes.length}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </div>
      <Card>
        <CardContent>
          <h3 className="text-sm font-semibold mb-3">Invite a tutor</h3>
          <CreateStaffForm action={createTutorAction} showSubject submitLabel="Invite tutor" permalink="/tutors" />
        </CardContent>
      </Card>
    </div>
  );
}

async function AssistantsTab({ editingId }: { editingId: number }) {
  const [assistants, classSubjects] = await Promise.all([
    prisma.assistant.findMany({
      include: {
        user: { select: { name: true, email: true } },
        classes: { select: { class: { select: { name: true } } } },
      },
      orderBy: { id: "asc" },
    }),
    prisma.class.findMany({ distinct: ["subject"], select: { subject: true }, orderBy: { subject: "asc" } }),
  ]);
  const subjects = classSubjects.map(({ subject }) => subject);
  const editing = assistants.find((assistant) => assistant.id === editingId);

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="min-w-0 lg:col-span-2">
        {assistants.length === 0 ? (
          <EmptyState icon={Users} title="No assistants yet" />
        ) : (
          <Table>
            <THead><TR><TH>Name</TH><TH>Email</TH><TH>Assigned Subjects</TH><TH>Access</TH></TR></THead>
            <TBody>
              {assistants.map((a) => (
                <TR key={a.id}>
                  <TD className="wrap-anywhere">{a.user.name}</TD>
                  <TD className="wrap-anywhere">{a.user.email}</TD>
                  <TD className="wrap-anywhere">
                    {a.subjects.join(", ") || "—"}
                    {a.classes.length > 0 && (
                      <p className="mt-1 text-xs text-muted">Classes: {a.classes.map(({ class: cls }) => cls.name).join(", ")}</p>
                    )}
                  </TD>
                  <TD>
                    <ButtonLink href={`${assistantsPath}&assistant=${a.id}`} variant="outline" size="sm" className="whitespace-nowrap">
                      Edit access
                    </ButtonLink>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </div>
      <Card>
        <CardContent>
          {editing ? (
            <>
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="text-sm font-semibold">Edit access for {editing.user.name}</h3>
                <ButtonLink href={assistantsPath} variant="outline" size="sm">Done</ButtonLink>
              </div>
              <EditAssistantAccessForm
                key={editing.id}
                action={updateAssistantSubjectsAction.bind(null, editing.id)}
                subjects={[...new Set([...subjects, ...editing.subjects])].sort()}
                selected={editing.subjects}
                previousClasses={editing.classes.map(({ class: cls }) => cls.name)}
              />
            </>
          ) : (
            <>
              <h3 className="text-sm font-semibold mb-3">Add assistant</h3>
              <CreateStaffForm action={createAssistantAction} assistantSubjects={subjects} submitLabel="Create assistant" />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
