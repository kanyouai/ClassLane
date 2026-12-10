import { EmptyState } from "@/components/ui/empty-state";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { campusDb } from "@/lib/campus-db";
import { formatSessionTime } from "@/lib/campus-time";
import { getCampusTimeZone } from "@/lib/campus-settings";

export async function LearningHistory({ actorId, studentId, classId, resultsOnly = false, limit }: {
  actorId: number;
  studentId: number;
  classId?: number;
  resultsOnly?: boolean;
  limit?: number;
}) {
  const [[marks, attendance], timeZone] = await Promise.all([campusDb(actorId, (tx) => Promise.all([
    tx.mark.findMany({
      where: { studentId, classId, publishedAt: { not: null } },
      orderBy: { publishedAt: "desc" },
      take: limit,
      select: { id: true, title: true, score: true, maxScore: true, class: { select: { name: true } } },
    }),
    resultsOnly ? [] : tx.attendance.findMany({
      where: { studentId, classId },
      orderBy: { session: { startsAt: "desc" } },
      take: limit,
      select: {
        sessionId: true, status: true,
        session: { select: { title: true, startsAt: true, class: { select: { name: true } } } },
      },
    }),
  ])), getCampusTimeZone()]);
  return (
    <div className="space-y-6">
      {!resultsOnly && (
        <section className="space-y-3">
          <h2 className="font-semibold">Attendance</h2>
          {attendance.length ? (
            <Table>
              <THead><TR><TH>Session</TH><TH>Date</TH><TH>Status</TH></TR></THead>
              <TBody>{attendance.map(({ sessionId, status, session }) => (
                <TR key={sessionId}>
                  <TD>{session.title}<span className="block text-xs text-muted">{session.class.name}</span></TD>
                  <TD>{formatSessionTime(session.startsAt, timeZone)}</TD>
                  <TD className="capitalize">{status.toLowerCase()}</TD>
                </TR>
              ))}</TBody>
            </Table>
          ) : <EmptyState title="No attendance recorded yet" />}
        </section>
      )}
      <section className="space-y-3">
        {!resultsOnly && <h2 className="font-semibold">Published results</h2>}
        {marks.length ? (
          <Table>
            <THead><TR><TH>Assessment</TH><TH>Class</TH><TH>Score</TH></TR></THead>
            <TBody>{marks.map((mark) => (
              <TR key={mark.id}><TD>{mark.title}</TD><TD>{mark.class.name}</TD><TD>{mark.score}/{mark.maxScore}</TD></TR>
            ))}</TBody>
          </Table>
        ) : <EmptyState title="No published results yet" />}
      </section>
    </div>
  );
}
