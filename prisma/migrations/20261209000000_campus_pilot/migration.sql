BEGIN;

-- CreateEnum
CREATE TYPE "AttendanceStatus" AS ENUM ('PRESENT', 'LATE', 'ABSENT', 'EXCUSED');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "authVersion" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Mark" ADD COLUMN     "publishedAt" TIMESTAMPTZ(3);

-- CreateTable
CREATE TABLE "ClassSession" (
    "id" SERIAL NOT NULL,
    "classId" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "startsAt" TIMESTAMPTZ(3) NOT NULL,
    "endsAt" TIMESTAMPTZ(3) NOT NULL,
    "location" TEXT,

    CONSTRAINT "ClassSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Attendance" (
    "sessionId" INTEGER NOT NULL,
    "classId" INTEGER NOT NULL,
    "studentId" INTEGER NOT NULL,
    "status" "AttendanceStatus" NOT NULL,
    "recordedById" INTEGER NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Attendance_pkey" PRIMARY KEY ("sessionId","studentId")
);

-- CreateIndex
CREATE INDEX "ClassSession_classId_startsAt_idx" ON "ClassSession"("classId", "startsAt");

-- CreateIndex
CREATE UNIQUE INDEX "ClassSession_id_classId_key" ON "ClassSession"("id", "classId");

-- CreateIndex
CREATE INDEX "Attendance_studentId_classId_idx" ON "Attendance"("studentId", "classId");

-- CreateIndex
CREATE INDEX "Mark_studentId_publishedAt_idx" ON "Mark"("studentId", "publishedAt");

-- AddForeignKey
ALTER TABLE "ClassSession" ADD CONSTRAINT "ClassSession_classId_fkey" FOREIGN KEY ("classId") REFERENCES "Class"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Attendance" ADD CONSTRAINT "Attendance_sessionId_classId_fkey" FOREIGN KEY ("sessionId", "classId") REFERENCES "ClassSession"("id", "classId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Attendance" ADD CONSTRAINT "Attendance_classId_studentId_fkey" FOREIGN KEY ("classId", "studentId") REFERENCES "Enrollment"("classId", "studentId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Attendance" ADD CONSTRAINT "Attendance_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Previously visible results keep their original release date (legacy timestamps are UTC).
UPDATE "Mark" SET "publishedAt" = "createdAt" AT TIME ZONE 'UTC';
ALTER TABLE "ClassSession" ADD CONSTRAINT "ClassSession_valid_dates" CHECK ("endsAt" > "startsAt");
ALTER TABLE "Mark" ADD CONSTRAINT "Mark_valid_score"
  CHECK ("maxScore" > 0 AND score >= 0 AND score <= "maxScore" AND "maxScore" < 'Infinity'::float8) NOT VALID;

CREATE FUNCTION spark_actor_id() RETURNS integer LANGUAGE sql STABLE AS $$
  SELECT NULLIF(current_setting('spark.actor_id', true), '')::integer
$$;

CREATE FUNCTION spark_actor_role() RETURNS "Role" LANGUAGE sql STABLE AS $$
  SELECT role FROM "User"
  WHERE id = spark_actor_id() AND status = 'ACTIVE' AND NOT "mustChangePassword"
$$;

CREATE FUNCTION spark_teaches(cid integer) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT spark_actor_role() = 'ADMIN' OR (
    spark_actor_role() = 'TUTOR' AND EXISTS (
      SELECT 1 FROM "Class" c JOIN "Tutor" t ON t.id = c."tutorId"
      WHERE c.id = cid AND t."userId" = spark_actor_id()
    )
  )
$$;

CREATE FUNCTION spark_assists(cid integer) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT spark_actor_role() = 'ASSISTANT' AND EXISTS (
    SELECT 1 FROM "Class" c JOIN "Assistant" a ON a."userId" = spark_actor_id()
    WHERE c.id = cid AND (c.subject = ANY(a.subjects) OR EXISTS (
      SELECT 1 FROM "ClassAssistant" ca WHERE ca."classId" = cid AND ca."assistantId" = a.id
    ))
  )
$$;

CREATE FUNCTION spark_enrolled(cid integer, sid integer, active_only boolean)
RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM "Enrollment" e JOIN "Student" s ON s.id = e."studentId"
    JOIN "User" u ON u.id = s."userId"
    WHERE e."classId" = cid AND e."studentId" = sid
      AND (e.status = 'ACTIVE' OR (NOT active_only AND e.status = 'COMPLETED'))
      AND s.status = 'ACTIVE' AND u.status = 'ACTIVE'
  )
$$;

CREATE FUNCTION spark_reads_student(sid integer) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT CASE spark_actor_role()
    WHEN 'STUDENT' THEN EXISTS (SELECT 1 FROM "Student" WHERE id = sid AND "userId" = spark_actor_id())
    WHEN 'PARENT' THEN EXISTS (SELECT 1 FROM "ParentStudent" WHERE "studentId" = sid AND "parentUserId" = spark_actor_id())
    ELSE false
  END
$$;

ALTER TABLE "Mark" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Mark" FORCE ROW LEVEL SECURITY;
CREATE POLICY spark_mark_read ON "Mark" FOR SELECT USING (
  spark_teaches("classId") OR ("publishedAt" IS NOT NULL AND (
    spark_assists("classId") OR (spark_reads_student("studentId") AND spark_enrolled("classId", "studentId", false))
  ))
);
CREATE POLICY spark_mark_insert ON "Mark" FOR INSERT WITH CHECK (
  spark_teaches("classId") AND "publishedAt" IS NULL
    AND "addedById" = spark_actor_id() AND spark_enrolled("classId", "studentId", true)
);
CREATE POLICY spark_mark_update ON "Mark" FOR UPDATE
  USING (spark_teaches("classId") AND "publishedAt" IS NULL)
  WITH CHECK (spark_teaches("classId") AND spark_enrolled("classId", "studentId", true));
CREATE POLICY spark_mark_delete ON "Mark" FOR DELETE USING (spark_teaches("classId") AND "publishedAt" IS NULL);

ALTER TABLE "Attendance" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Attendance" FORCE ROW LEVEL SECURITY;
CREATE POLICY spark_attendance_read ON "Attendance" FOR SELECT USING (
  spark_teaches("classId") OR (spark_reads_student("studentId") AND spark_enrolled("classId", "studentId", false))
);
CREATE POLICY spark_attendance_insert ON "Attendance" FOR INSERT WITH CHECK (
  spark_teaches("classId") AND spark_enrolled("classId", "studentId", true) AND "recordedById" = spark_actor_id()
);
CREATE POLICY spark_attendance_update ON "Attendance" FOR UPDATE USING (spark_teaches("classId"))
  WITH CHECK (spark_teaches("classId") AND spark_enrolled("classId", "studentId", true) AND "recordedById" = spark_actor_id());

ALTER TABLE "ClassSession" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ClassSession" FORCE ROW LEVEL SECURITY;
CREATE POLICY spark_session_read ON "ClassSession" FOR SELECT USING (
  spark_teaches("classId") OR (
    spark_actor_role() = 'STUDENT' AND EXISTS (
      SELECT 1 FROM "Student" s WHERE s."userId" = spark_actor_id() AND spark_enrolled("classId", s.id, false)
    )
  ) OR (
    spark_actor_role() = 'PARENT' AND EXISTS (
      SELECT 1 FROM "Attendance" a WHERE a."sessionId" = "ClassSession".id
        AND spark_reads_student(a."studentId") AND spark_enrolled(a."classId", a."studentId", false)
    )
  )
);
CREATE POLICY spark_session_admin ON "ClassSession" FOR ALL
  USING (spark_actor_role() = 'ADMIN') WITH CHECK (spark_actor_role() = 'ADMIN');

COMMIT;
