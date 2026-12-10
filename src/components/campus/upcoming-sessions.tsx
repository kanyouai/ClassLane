import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { campusDb } from "@/lib/campus-db";
import { getCampusTimeZone } from "@/lib/campus-settings";
import { formatSessionTime } from "@/lib/campus-time";

export async function UpcomingSessions({
  actorId, studentId, tutorId, classId, guardian = false, reminders = false, limit = 8, showLinks = true,
}: {
  actorId: number;
  studentId?: number;
  tutorId?: number;
  classId?: number;
  guardian?: boolean;
  reminders?: boolean;
  limit?: number;
  showLinks?: boolean;
}) {
  const now = new Date();
  const where: Prisma.ClassSessionWhereInput = {
    classId,
    endsAt: { gt: now },
    class: {
      status: "ACTIVE",
      tutorId,
      ...(studentId ? { enrollments: { some: { studentId, status: "ACTIVE" } } } : {}),
    },
  };
  const [[available, cancellations, due], timeZone] = await Promise.all([
    campusDb(actorId, (tx) => Promise.all([
      tx.classSession.findMany({
        where: { ...where, cancelledAt: null }, orderBy: { startsAt: "asc" }, take: limit,
        include: { class: { select: { name: true } } },
      }),
      tx.classSession.findMany({
        where: { ...where, cancelledAt: { not: null } }, orderBy: { cancelledAt: "desc" }, take: 3,
        include: { class: { select: { name: true } } },
      }),
      reminders ? tx.classSession.findFirst({
        where: { ...where, cancelledAt: null, startsAt: { gt: now, lte: new Date(now.getTime() + 86_400_000) } },
        orderBy: { startsAt: "asc" }, select: { id: true },
      }) : null,
    ])),
    getCampusTimeZone(),
  ]);
  const sessions = [...available, ...cancellations];
  const base = guardian ? `/parent/progress/${studentId}` : studentId ? "/student/classes" : tutorId ? "/tutor/classes" : "/classes";
  return (
    <section className="min-w-0 space-y-3">
      <h2 className="font-semibold">Upcoming sessions</h2>
      {!sessions.length ? <EmptyState title="No upcoming sessions" /> :
        sessions.map((session) => (
          <Card key={session.id}>
            <CardContent>
              {showLinks ? (
                <Link className="font-semibold text-primary hover:underline" href={`${base}/${session.classId}${studentId ? "" : `?tab=sessions&session=${session.id}`}`}>
                  {session.title}
                </Link>
              ) : <span className="font-semibold">{session.title}</span>}
              {session.cancelledAt && <span className="ml-2"><Badge tone="gray">Cancelled</Badge></span>}
              {session.id === due?.id && <span className="ml-2"><Badge tone="blue">Reminder · within 24 hours</Badge></span>}
              <p className="text-sm text-muted">{session.class.name} · {formatSessionTime(session.startsAt, timeZone)}</p>
              {session.location && <p className="text-sm text-muted">{session.location}</p>}
            </CardContent>
          </Card>
        ))}
    </section>
  );
}
