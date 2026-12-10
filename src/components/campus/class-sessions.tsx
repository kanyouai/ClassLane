import { CampusActionForm } from "@/components/campus/action-form";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Input, Select } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { campusDb } from "@/lib/campus-db";
import { getCampusTimeZone } from "@/lib/campus-settings";
import { campusWallTime, formatSessionTime } from "@/lib/campus-time";
import { saveAttendanceAction } from "@/lib/actions/campus";
import { changeSessionAction, createSessionAction } from "@/lib/actions/schedule";

type ScheduleFields = { title: string; startsAt: Date; endsAt: Date; location: string | null };

function SessionFields({ suffix, timeZone, session }: {
  suffix: string;
  timeZone: string;
  session?: ScheduleFields;
}) {
  return (
    <div className="space-y-2">
      <Field label="Session title" htmlFor={`${suffix}-title`}>
        <Input id={`${suffix}-title`} name="title" maxLength={100} required defaultValue={session?.title} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Starts at (local time)" htmlFor={`${suffix}-start`}>
          <Input id={`${suffix}-start`} name="startsAt" type="datetime-local" required defaultValue={session && campusWallTime(session.startsAt, timeZone)} />
        </Field>
        <Field label="Ends at (local time)" htmlFor={`${suffix}-end`}>
          <Input id={`${suffix}-end`} name="endsAt" type="datetime-local" required defaultValue={session && campusWallTime(session.endsAt, timeZone)} />
        </Field>
      </div>
      <Field label="Location" htmlFor={`${suffix}-loc`}>
        <Input id={`${suffix}-loc`} name="location" maxLength={160} defaultValue={session?.location ?? ""} />
      </Field>
    </div>
  );
}

function ChangeScope({ id, recurring }: { id: string; recurring: boolean }) {
  return recurring ? (
    <Field label="Apply change to" htmlFor={id}>
      <Select id={id} name="scope" defaultValue="one">
        <option value="one">This lesson only</option>
        <option value="following">This and following lessons</option>
      </Select>
    </Field>
  ) : <input type="hidden" name="scope" value="one" />;
}

export async function ClassSessions({ userId, classId, canSchedule, focusedId }: {
  userId: number;
  classId: number;
  canSchedule: boolean;
  focusedId?: number | null;
}) {
  const [[sessions, roster], timeZone] = await Promise.all([
    campusDb(userId, (tx) => Promise.all([
      tx.classSession.findMany({
        where: { classId },
        orderBy: { startsAt: "asc" },
        include: { attendance: { select: { studentId: true, status: true }, orderBy: { studentId: "asc" } } },
      }),
      tx.enrollment.findMany({
        where: { classId, status: "ACTIVE", student: { status: "ACTIVE", user: { status: "ACTIVE" } } },
        select: { student: { select: { id: true, user: { select: { name: true } } } } },
        orderBy: { student: { user: { name: "asc" } } },
      }),
    ])),
    getCampusTimeZone(),
  ]);
  const now = new Date();
  const timetable = [
    ...sessions.filter((session) => session.endsAt >= now),
    ...sessions.filter((session) => session.endsAt < now).reverse(),
  ];
  return (
    <div className="space-y-4">
      {canSchedule && (
        <Card>
          <CardContent>
            <h2 className="mb-1 text-sm font-semibold">Schedule a session</h2>
            <p className="mb-3 text-sm text-muted">Academy time zone · {timeZone}</p>
            <CampusActionForm action={createSessionAction.bind(null, classId)} label="Schedule session">
              <SessionFields suffix="session" timeZone={timeZone} />
              <Field label="Number of weekly lessons" htmlFor="session-weeks" hint="One lesson or up to 52 at the same local time each week.">
                <Input id="session-weeks" name="weeks" type="number" min={1} max={52} defaultValue={1} required />
              </Field>
            </CampusActionForm>
          </CardContent>
        </Card>
      )}
      {!sessions.length && <EmptyState title="No sessions scheduled" />}
      {timetable.map((session) => {
        const recorded = new Map(session.attendance.map(({ studentId, status }) => [studentId, status]));
        const upcoming = session.startsAt > now;
        const change = changeSessionAction.bind(null, session.id, session.revision);
        return (
          <Card key={session.id}>
            <CardContent>
              <details id={`session-${session.id}`} open={focusedId === session.id || undefined}>
                <summary className="cursor-pointer">
                  <span className={session.cancelledAt ? "font-semibold line-through" : "font-semibold"}>{session.title}</span>
                  <span className="ml-2 text-sm text-muted">{formatSessionTime(session.startsAt, timeZone)}</span>
                  {session.cancelledAt && <span className="ml-2"><Badge tone="gray">Cancelled</Badge></span>}
                </summary>
                <p className="py-2 text-sm text-muted">
                  Ends {formatSessionTime(session.endsAt, timeZone)}{session.location && ` · ${session.location}`}
                </p>
                {session.cancelledAt ? <p className="text-sm text-muted">This session will not take place.</p> :
                  upcoming ? <p className="text-sm text-muted">Attendance opens at the session start time.</p> :
                  roster.length === 0 ? <p className="text-sm text-muted">There are no active students on the roster.</p> : (
                    <CampusActionForm action={saveAttendanceAction.bind(null, session.id)} label="Save attendance">
                      <fieldset key={JSON.stringify(session.attendance)} className="space-y-2">
                        <legend className="mb-2 text-sm font-medium">Attendance</legend>
                        {roster.map(({ student }) => (
                          <Field key={student.id} label={student.user.name} htmlFor={`att-${session.id}-${student.id}`}>
                            <Select id={`att-${session.id}-${student.id}`} name={`attendance:${student.id}`} defaultValue={recorded.get(student.id) ?? ""}>
                              <option value="" disabled={recorded.has(student.id)}>Unmarked</option>
                              <option value="PRESENT">Present</option>
                              <option value="LATE">Late</option>
                              <option value="ABSENT">Absent</option>
                              <option value="EXCUSED">Excused</option>
                            </Select>
                          </Field>
                        ))}
                      </fieldset>
                    </CampusActionForm>
                  )}
                {canSchedule && upcoming && !session.cancelledAt && (
                  <div className="mt-3 grid gap-3">
                    <details className="rounded-lg border border-border p-3">
                      <summary className="cursor-pointer text-sm font-medium">Reschedule lesson</summary>
                      <div className="mt-3">
                        <CampusActionForm action={change} label="Save schedule change">
                          <input type="hidden" name="operation" value="reschedule" />
                          <SessionFields key={session.revision} suffix={`edit-${session.id}`} timeZone={timeZone} session={session} />
                          <ChangeScope id={`edit-scope-${session.id}`} recurring={Boolean(session.seriesId)} />
                        </CampusActionForm>
                      </div>
                    </details>
                    <details className="rounded-lg border border-border p-3">
                      <summary className="cursor-pointer text-sm font-medium">Cancel lesson</summary>
                      <div className="mt-3">
                        <CampusActionForm action={change} label="Confirm cancellation" variant="outline">
                          <input type="hidden" name="operation" value="cancel" />
                          <ChangeScope id={`cancel-scope-${session.id}`} recurring={Boolean(session.seriesId)} />
                        </CampusActionForm>
                      </div>
                    </details>
                  </div>
                )}
              </details>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
