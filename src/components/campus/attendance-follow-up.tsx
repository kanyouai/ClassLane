import Link from "next/link";
import { CampusActionForm } from "@/components/campus/action-form";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { campusDb } from "@/lib/campus-db";
import { getCampusTimeZone } from "@/lib/campus-settings";
import { formatSessionTime } from "@/lib/campus-time";
import { markAttendanceFollowUp } from "@/lib/actions/campus";

export async function AttendanceFollowUp({ actorId, tutorId }: { actorId: number; tutorId?: number }) {
  const now = new Date();
  const [sessions, timeZone] = await Promise.all([
    campusDb(actorId, (tx) => tx.classSession.findMany({
      where: {
        cancelledAt: null,
        endsAt: { gte: new Date(now.getTime() - 14 * 86_400_000), lte: now },
        class: { tutorId },
      },
      orderBy: { startsAt: "desc" },
      select: {
        id: true, title: true, startsAt: true, classId: true,
        attendance: { select: { studentId: true, status: true, followedUpAt: true } },
        class: {
          select: {
            name: true,
            enrollments: {
              where: { status: "ACTIVE", student: { status: "ACTIVE", user: { status: "ACTIVE" } } },
              select: { enrolledAt: true, studentId: true, student: { select: { user: { select: { name: true } } } } },
            },
          },
        },
      },
    })),
    getCampusTimeZone(),
  ]);
  const rows = sessions.flatMap((session) => {
    const attendance = new Map(session.attendance.map((record) => [record.studentId, record]));
    const roster = session.class.enrollments.filter((row) => row.enrolledAt <= session.startsAt);
    const unmarked = roster.filter((row) => !attendance.has(row.studentId));
    const missed = session.class.enrollments.filter((row) => {
      const entry = attendance.get(row.studentId);
      return entry?.status === "ABSENT" && !entry.followedUpAt;
    });
    return unmarked.length || missed.length ? [{ session, unmarked, missed }] : [];
  });
  const base = tutorId ? "/tutor/classes" : "/classes";
  return (
    <section className="min-w-0 space-y-3">
      <h2 className="font-semibold">Attendance follow-up</h2>
      <p className="text-sm text-muted">Unmarked attendance and missed lessons in the last 14 days.</p>
      {!rows.length ? <EmptyState title="No attendance follow-up needed" /> : rows.slice(0, 12).map(({ session, unmarked, missed }) => (
        <Card key={session.id}><CardContent className="space-y-2">
          <div>
            <Link className="font-medium text-primary hover:underline" href={`${base}/${session.classId}?tab=sessions&session=${session.id}`}>{session.title}</Link>
            <p className="text-sm text-muted">{session.class.name} · {formatSessionTime(session.startsAt, timeZone)}</p>
          </div>
          {unmarked.length > 0 && <p className="text-sm"><Badge tone="amber">Unmarked · {unmarked.length}</Badge>{" "}{unmarked.map((row) => row.student.user.name).join(", ")}</p>}
          {missed.map((row) => (
            <div key={row.studentId} className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm"><Badge tone="red">Absent</Badge>{" "}{row.student.user.name}</p>
              <CampusActionForm
                action={markAttendanceFollowUp.bind(null, session.id, row.studentId)}
                label={`Mark followed up: ${row.student.user.name}`} variant="outline"
              />
            </div>
          ))}
        </CardContent></Card>
      ))}
    </section>
  );
}
