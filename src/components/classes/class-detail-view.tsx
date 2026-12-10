import Link from "next/link";
import { FileText, Video, Users as UsersIcon } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { campusDb } from "@/lib/campus-db";
import { CampusActionForm } from "@/components/campus/action-form";
import { ClassSessions } from "@/components/campus/class-sessions";
import { formatDate, formatDateTime } from "@/lib/utils";
import type { ClassCapabilities } from "@/lib/permissions";
import { Tabs } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Badge, statusTone } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { DeleteButton } from "@/components/ui/delete-button";
import { UploadMaterialForm } from "@/components/classes/upload-material-form";
import { isBlobEnabled } from "@/lib/storage";
import { AddMarkForm } from "@/components/classes/add-mark-form";
import { AddMistakeForm } from "@/components/classes/add-mistake-form";
import { AddNoteForm } from "@/components/classes/add-note-form";
import { EnrollStudentForm } from "@/components/classes/enroll-student-form";
import { deleteMaterialAction } from "@/lib/actions/materials";
import { deleteMarkAction, publishMarkAction } from "@/lib/actions/marks";
import { setMistakeStatusAction } from "@/lib/actions/mistakes";
import { deleteNoteAction } from "@/lib/actions/notes";
import { setEnrollmentStatusAction } from "@/lib/actions/classes";

export async function ClassDetailView({
  classId,
  tab,
  basePath,
  capabilities,
  actorId,
  focusedSession,
}: {
  classId: number;
  tab: string;
  basePath: string;
  capabilities: ClassCapabilities;
  actorId: number;
  focusedSession?: number | null;
}) {
  const cls = await campusDb(actorId, (tx) => tx.class.findUnique({
    where: { id: classId },
    include: {
      tutor: { include: { user: true } },
      assistants: { include: { assistant: { include: { user: true } } } },
      enrollments: { include: { student: { include: { user: true } } } },
      materials: { include: { uploadedBy: true }, orderBy: { createdAt: "desc" } },
      marks: { include: { student: { include: { user: true } } }, orderBy: { createdAt: "desc" } },
      mistakes: { include: { student: { include: { user: true } } }, orderBy: { createdAt: "desc" } },
      notes: { include: { author: true, student: { include: { user: true } } }, orderBy: { createdAt: "desc" } },
    },
  }));

  if (!cls) return <EmptyState icon={UsersIcon} title="Class not found" />;

  const students = cls.enrollments.map((e) => ({ id: e.student.id, name: e.student.user.name }));
  const enrolledIds = new Set(cls.enrollments.map((e) => e.studentId));
  const allStudents = capabilities.canEnroll && tab === "students"
    ? await prisma.student.findMany({ where: { status: "ACTIVE", user: { status: "ACTIVE" } }, include: { user: true } })
    : [];
  const availableStudents = allStudents
    .filter((s) => !enrolledIds.has(s.id))
    .map((s) => ({ id: s.id, name: s.user.name, studentCode: s.studentCode }));

  const files = cls.materials.filter((m) => m.kind === "FILE");
  const recordings = cls.materials.filter((m) => m.kind === "RECORDING");

  const ranking = [...students]
    .map((s) => {
      const studentMarks = cls.marks.filter((m) => m.studentId === s.id && m.publishedAt);
      const avg = studentMarks.length
        ? studentMarks.reduce((sum, m) => sum + (m.maxScore > 0 ? m.score / m.maxScore : 0), 0) / studentMarks.length
        : null;
      return { ...s, avg };
    })
    .sort((a, b) => (b.avg ?? -1) - (a.avg ?? -1));

  const base = `${basePath}/${classId}`;
  const tabs = [
    { key: "students", label: "Students", href: base },
    ...(capabilities.canAddMark ? [{ key: "sessions", label: "Sessions", href: `${base}?tab=sessions` }] : []),
    { key: "files", label: "Files", href: `${base}?tab=files` },
    { key: "recordings", label: "Recordings", href: `${base}?tab=recordings` },
    { key: "marks", label: "Results", href: `${base}?tab=marks` },
  ];

  return (
    <div>
      <Tabs items={tabs} active={tab} />

      {tab === "sessions" && capabilities.canAddMark && (
        <ClassSessions userId={actorId} classId={classId} canSchedule={basePath === "/classes"} focusedId={focusedSession} />
      )}

      {tab === "students" && (
        <div className="space-y-4">
          {capabilities.canEnroll && (
            <Card>
              <CardContent>
                <h3 className="text-sm font-semibold mb-3">Enroll a student</h3>
                <EnrollStudentForm classId={classId} students={availableStudents} />
              </CardContent>
            </Card>
          )}
          {cls.enrollments.length === 0 ? (
            <EmptyState icon={UsersIcon} title="No students enrolled yet" />
          ) : (
            <Table>
              <THead><TR><TH>Student</TH><TH>Student ID</TH><TH>Enrolled</TH><TH>Status</TH>{capabilities.canEnroll && <TH />}</TR></THead>
              <TBody>
                {cls.enrollments.map((e) => (
                  <TR key={e.id}>
                    <TD>
                      {basePath === "/classes" ? (
                        <Link href={`/students/${e.student.id}`} className="text-primary hover:underline">
                          {e.student.user.name}
                        </Link>
                      ) : (
                        e.student.user.name
                      )}
                    </TD>
                    <TD className="font-mono text-xs">{e.student.studentCode}</TD>
                    <TD>{formatDate(e.enrolledAt)}</TD>
                    <TD><Badge tone={statusTone(e.status)}>{e.status}</Badge></TD>
                    {capabilities.canEnroll && (
                      <TD>
                        <form
                          action={async (formData) => {
                            "use server";
                            await setEnrollmentStatusAction(undefined, formData);
                          }}
                        >
                          <input type="hidden" name="id" value={e.id} />
                          <input type="hidden" name="status" value={e.status === "WITHDRAWN" ? "ACTIVE" : "WITHDRAWN"} />
                          <button className="text-xs text-primary hover:underline">
                            {e.status === "WITHDRAWN" ? "Reactivate" : "Withdraw"}
                          </button>
                        </form>
                      </TD>
                    )}
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </div>
      )}

      {(tab === "files" || tab === "recordings") && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-2">
            {(tab === "files" ? files : recordings).length === 0 ? (
              <EmptyState icon={tab === "files" ? FileText : Video} title={`No ${tab} uploaded yet`} />
            ) : (
              (tab === "files" ? files : recordings).map((m) => (
                <Card key={m.id}>
                  <CardContent className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <a href={`/api/files/${m.id}`} target="_blank" rel="noreferrer" className="font-medium text-sm text-primary hover:underline truncate block">
                        {m.title}
                      </a>
                      {m.description && <p className="text-xs text-muted mt-0.5">{m.description}</p>}
                      <p className="text-xs text-muted mt-1">
                        {m.uploadedBy.name} · {formatDateTime(m.createdAt)}
                      </p>
                    </div>
                    {capabilities.canDeleteMaterial && (
                      <DeleteButton action={deleteMaterialAction} id={m.id} confirmMessage="Delete this material?" />
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
          {capabilities.canUploadMaterial && (
            <Card>
              <CardContent>
                <h3 className="text-sm font-semibold mb-3">Upload {tab === "files" ? "a file" : "a recording"}</h3>
                <UploadMaterialForm
                  classId={classId}
                  kind={tab === "files" ? "FILE" : "RECORDING"}
                  directUpload={isBlobEnabled()}
                />
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {tab === "marks" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            {cls.marks.length === 0 ? (
              <EmptyState icon={FileText} title="No marks added yet" />
            ) : (
              <Table>
                <THead><TR><TH>Student</TH><TH>Assessment</TH><TH>Score</TH><TH>Status</TH>{capabilities.canDeleteMark && <TH>Actions</TH>}</TR></THead>
                <TBody>
                  {cls.marks.map((m) => (
                    <TR key={m.id}>
                      <TD>{m.student.user.name}</TD>
                      <TD>{m.title}</TD>
                      <TD>{m.score}/{m.maxScore}</TD>
                      <TD>{m.publishedAt ? "Published" : "Draft"}</TD>
                      {capabilities.canDeleteMark && (
                        <TD>{!m.publishedAt && (
                          <div className="flex flex-wrap items-start gap-2">
                            <CampusActionForm action={publishMarkAction.bind(null, m.id)} label="Publish result" />
                            <DeleteButton action={deleteMarkAction} id={m.id} confirmMessage="Delete this draft?" />
                            <details className="basis-full">
                              <summary className="cursor-pointer text-sm text-primary">Edit draft</summary>
                              <AddMarkForm
                                classId={classId}
                                students={[{ id: m.studentId, name: m.student.user.name }]}
                                draft={{ id: m.id, title: m.title, score: m.score, maxScore: m.maxScore }}
                              />
                            </details>
                          </div>
                        )}</TD>
                      )}
                    </TR>
                  ))}
                </TBody>
              </Table>
            )}
          </div>
          {capabilities.canAddMark && (
            <Card>
              <CardContent>
                <h3 className="text-sm font-semibold mb-3">New assessment result</h3>
                <AddMarkForm classId={classId} students={cls.enrollments
                  .filter((e) => e.status === "ACTIVE" && e.student.status === "ACTIVE" && e.student.user.status === "ACTIVE")
                  .map((e) => ({ id: e.studentId, name: e.student.user.name }))} />
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {tab === "mistakes" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            {cls.mistakes.length === 0 ? (
              <EmptyState icon={FileText} title="No mistakes tracked yet" />
            ) : (
              <Table>
                <THead><TR><TH>Student</TH><TH>Topic</TH><TH>Severity</TH><TH>Status</TH>{capabilities.canSetMistakeStatus && <TH />}</TR></THead>
                <TBody>
                  {cls.mistakes.map((m) => (
                    <TR key={m.id}>
                      <TD>{m.student.user.name}<div className="text-xs text-muted">{m.description}</div></TD>
                      <TD>{m.topic}</TD>
                      <TD><Badge tone={statusTone(m.severity)}>{m.severity}</Badge></TD>
                      <TD><Badge tone={statusTone(m.status)}>{m.status}</Badge></TD>
                      {capabilities.canSetMistakeStatus && (
                        <TD>
                          <form
                            action={async (formData) => {
                              "use server";
                              await setMistakeStatusAction(undefined, formData);
                            }}
                            className="flex items-center gap-1"
                          >
                            <input type="hidden" name="id" value={m.id} />
                            <select name="status" defaultValue={m.status} className="text-xs border border-border rounded-md bg-surface px-1.5 py-1">
                              <option value="OPEN">Open</option>
                              <option value="IMPROVING">Improving</option>
                              <option value="SOLVED">Solved</option>
                            </select>
                            <button className="text-xs text-primary hover:underline">Save</button>
                          </form>
                        </TD>
                      )}
                    </TR>
                  ))}
                </TBody>
              </Table>
            )}
          </div>
          {capabilities.canAddMistake && (
            <Card>
              <CardContent>
                <h3 className="text-sm font-semibold mb-3">Add mistake</h3>
                <AddMistakeForm classId={classId} students={students} />
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {tab === "ranking" &&
        (ranking.length === 0 ? (
          <EmptyState icon={UsersIcon} title="No students to rank yet" />
        ) : (
          <Table>
            <THead><TR><TH>Rank</TH><TH>Student</TH><TH>Average</TH></TR></THead>
            <TBody>
              {ranking.map((s, i) => (
                <TR key={s.id}>
                  <TD className="font-semibold">#{i + 1}</TD>
                  <TD>{s.name}</TD>
                  <TD>{s.avg !== null ? `${Math.round(s.avg * 100)}%` : "no marks yet"}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        ))}

      {tab === "notes" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-2">
            {cls.notes.length === 0 ? (
              <EmptyState icon={FileText} title="No practice notes yet" />
            ) : (
              cls.notes.map((n) => (
                <Card key={n.id}>
                  <CardContent className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-sm">{n.title}</p>
                      <p className="text-xs text-muted mb-1">
                        {n.student ? `For ${n.student.user.name}` : "Whole class"} · {n.author.name} · {formatDateTime(n.createdAt)}
                      </p>
                      <p className="text-sm whitespace-pre-wrap">{n.body}</p>
                    </div>
                    {capabilities.canDeleteNote && <DeleteButton action={deleteNoteAction} id={n.id} confirmMessage="Delete this note?" />}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
          {capabilities.canAddNote && (
            <Card>
              <CardContent>
                <h3 className="text-sm font-semibold mb-3">Add practice note</h3>
                <AddNoteForm classId={classId} students={students} />
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
