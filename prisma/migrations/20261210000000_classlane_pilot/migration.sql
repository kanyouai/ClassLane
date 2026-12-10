BEGIN;

ALTER TABLE "User" ADD COLUMN "lessonReminders" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "ClassSession"
  ADD COLUMN "seriesId" UUID,
  ADD COLUMN "cancelledAt" TIMESTAMPTZ(3),
  ADD COLUMN "revision" INTEGER NOT NULL DEFAULT 0;
CREATE INDEX "ClassSession_seriesId_startsAt_idx" ON "ClassSession"("seriesId", "startsAt");

CREATE TABLE "CampusSetting" (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  "timeZone" TEXT NOT NULL DEFAULT 'UTC'
);

ALTER TABLE "Notification" ADD COLUMN "sessionId" INTEGER;
CREATE INDEX "Notification_sessionId_idx" ON "Notification"("sessionId");
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_sessionId_fkey"
  FOREIGN KEY ("sessionId") REFERENCES "ClassSession"(id) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER POLICY spark_session_read ON "ClassSession" USING (
  spark_teaches("classId") OR (
    spark_actor_role() = 'STUDENT' AND EXISTS (
      SELECT 1 FROM "Student" s WHERE s."userId" = spark_actor_id()
        AND spark_enrolled("ClassSession"."classId", s.id, false)
    )
  ) OR (
    spark_actor_role() = 'PARENT' AND (
      ("ClassSession"."endsAt" > CURRENT_TIMESTAMP AND EXISTS (
        SELECT 1 FROM "ParentStudent" link WHERE link."parentUserId" = spark_actor_id()
          AND spark_enrolled("ClassSession"."classId", link."studentId", true)
      ))
      OR EXISTS (
        SELECT 1 FROM "Attendance" a WHERE a."sessionId" = "ClassSession".id
          AND spark_reads_student(a."studentId") AND spark_enrolled(a."classId", a."studentId", false)
      )
    )
  )
);

COMMIT;
