import { notFound } from "next/navigation";
import { campusDb, campusId } from "@/lib/campus-db";
import { requireUser } from "@/lib/current-user";
import { formatDate, formatMoney } from "@/lib/utils";
import { paymentStatus } from "@/lib/payments";
import { PageHeader } from "@/components/ui/page-header";
import { Tabs } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { EditStudentForm } from "@/components/students/edit-student-form";
import { AddPaymentForm } from "@/components/payments/add-payment-form";
import { ClipboardList } from "lucide-react";

export default async function StudentDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await requireUser(["ADMIN"]);
  const { id } = await params;
  const { tab = "overview" } = await searchParams;
  const studentId = campusId(id);
  if (!studentId) notFound();

  const student = await campusDb(user.id, (tx) => tx.student.findUnique({
    where: { id: studentId },
    include: {
      user: true,
      enrollments: { include: { class: { include: { tutor: { include: { user: true } } } } } },
      marks: { where: { publishedAt: { not: null } }, include: { class: true }, orderBy: { createdAt: "desc" } },
      mistakes: { include: { class: true }, orderBy: { createdAt: "desc" } },
      payments: { orderBy: { paidAt: "desc" } },
      parents: { include: { parent: true } },
      tickets: { orderBy: { createdAt: "desc" } },
    },
  }));

  if (!student) notFound();

  const paid = student.payments.reduce((s, p) => s + p.amount, 0);
  const balance = student.feeAmount - paid;
  const status = paymentStatus(student.feeAmount, paid);
  const avgPct = student.marks.length
    ? Math.round(
        (student.marks.reduce((s, m) => s + (m.maxScore > 0 ? m.score / m.maxScore : 0), 0) / student.marks.length) *
          100
      )
    : null;

  const base = `/students/${studentId}`;
  const tabs = [
    { key: "overview", label: "Overview", href: base },
    { key: "classes", label: "Classes", href: `${base}?tab=classes` },
    { key: "marks", label: "Marks", href: `${base}?tab=marks` },
    { key: "payments", label: "Payments", href: `${base}?tab=payments` },
    { key: "parents", label: "Guardians", href: `${base}?tab=parents` },
  ];

  return (
    <div>
      <PageHeader
        title={student.user.name}
        description={`Student ID: ${student.studentCode}`}
        actions={<Badge tone={student.status === "ACTIVE" ? "green" : "gray"}>{student.status}</Badge>}
      />
      <Tabs items={tabs} active={tab} />

      {tab === "overview" && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardContent>
              <h3 className="text-sm font-semibold mb-3">Details</h3>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-muted">Email</dt><dd>{student.user.email}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Phone</dt><dd>{student.phone ?? "—"}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Grade</dt><dd>{student.grade ?? "—"}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Classes</dt><dd>{student.enrollments.length}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Average mark</dt><dd>{avgPct !== null ? `${avgPct}%` : "—"}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Balance</dt><dd className="flex items-center gap-2">{formatMoney(balance)} <Badge tone={statusTone(status)}>{status}</Badge></dd></div>
              </dl>
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <h3 className="text-sm font-semibold mb-3">Edit student</h3>
              <EditStudentForm
                studentId={student.id}
                grade={student.grade}
                phone={student.phone}
                feeAmount={student.feeAmount}
                status={student.status}
              />
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "classes" &&
        (student.enrollments.length === 0 ? (
          <EmptyState icon={ClipboardList} title="Not enrolled in any class yet" />
        ) : (
          <Table>
            <THead>
              <TR><TH>Class</TH><TH>Subject</TH><TH>Tutor</TH><TH>Enrolled</TH><TH>Status</TH></TR>
            </THead>
            <TBody>
              {student.enrollments.map((e) => (
                <TR key={e.id}>
                  <TD>{e.class.name}</TD>
                  <TD>{e.class.subject}</TD>
                  <TD>{e.class.tutor?.user?.name ?? "Unassigned"}</TD>
                  <TD>{formatDate(e.enrolledAt)}</TD>
                  <TD><Badge tone={statusTone(e.status)}>{e.status}</Badge></TD>
                </TR>
              ))}
            </TBody>
          </Table>
        ))}

      {tab === "marks" &&
        (student.marks.length === 0 ? (
          <EmptyState icon={ClipboardList} title="No marks recorded yet" />
        ) : (
          <Table>
            <THead>
              <TR><TH>Class</TH><TH>Title</TH><TH>Score</TH><TH>Percentage</TH><TH>Date</TH></TR>
            </THead>
            <TBody>
              {student.marks.map((m) => (
                <TR key={m.id}>
                  <TD>{m.class.name}</TD>
                  <TD>{m.title}</TD>
                  <TD>{m.score}/{m.maxScore}</TD>
                  <TD>{m.maxScore > 0 ? Math.round((m.score / m.maxScore) * 100) : 0}%</TD>
                  <TD>{formatDate(m.createdAt)}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        ))}

      {tab === "mistakes" &&
        (student.mistakes.length === 0 ? (
          <EmptyState icon={ClipboardList} title="No mistakes tracked yet" />
        ) : (
          <Table>
            <THead>
              <TR><TH>Class</TH><TH>Topic</TH><TH>Severity</TH><TH>Status</TH><TH>Date</TH></TR>
            </THead>
            <TBody>
              {student.mistakes.map((m) => (
                <TR key={m.id}>
                  <TD>{m.class.name}</TD>
                  <TD>{m.topic}</TD>
                  <TD><Badge tone={statusTone(m.severity)}>{m.severity}</Badge></TD>
                  <TD><Badge tone={statusTone(m.status)}>{m.status}</Badge></TD>
                  <TD>{formatDate(m.createdAt)}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        ))}

      {tab === "payments" && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardContent>
              <h3 className="text-sm font-semibold mb-3">History</h3>
              {student.payments.length === 0 ? (
                <p className="text-sm text-muted">No payments recorded yet.</p>
              ) : (
                <div className="space-y-2">
                  {student.payments.map((p) => (
                    <div key={p.id} className="flex justify-between text-sm border-b border-border pb-2 last:border-0">
                      <span>{formatDate(p.paidAt)} · {p.method}{p.note ? ` · ${p.note}` : ""}</span>
                      <span className="font-medium">{formatMoney(p.amount)}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex justify-between text-sm font-semibold mt-3 pt-3 border-t border-border">
                <span>Balance</span>
                <span>{formatMoney(balance)}</span>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <h3 className="text-sm font-semibold mb-3">Record a payment</h3>
              <AddPaymentForm studentId={student.id} />
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "parents" &&
        (student.parents.length === 0 ? (
          <EmptyState icon={ClipboardList} title="No parent linked yet" description="Parents link themselves using the student ID and full name at sign up." />
        ) : (
          <Table>
            <THead><TR><TH>Name</TH><TH>Email</TH></TR></THead>
            <TBody>
              {student.parents.map((p) => (
                <TR key={p.id}><TD>{p.parent.name}</TD><TD>{p.parent.email}</TD></TR>
              ))}
            </TBody>
          </Table>
        ))}

      {tab === "support" &&
        (student.tickets.length === 0 ? (
          <EmptyState icon={ClipboardList} title="No support tickets for this student" />
        ) : (
          <Table>
            <THead><TR><TH>Subject</TH><TH>Category</TH><TH>Status</TH><TH>Date</TH></TR></THead>
            <TBody>
              {student.tickets.map((t) => (
                <TR key={t.id}>
                  <TD><a href={`/tickets/${t.id}`} className="text-primary hover:underline">{t.subject}</a></TD>
                  <TD>{t.category}</TD>
                  <TD><Badge tone={statusTone(t.status)}>{t.status}</Badge></TD>
                  <TD>{formatDate(t.createdAt)}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        ))}
    </div>
  );
}
