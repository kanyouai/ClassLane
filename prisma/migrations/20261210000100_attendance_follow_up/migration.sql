-- Allow staff to record that an absence has been followed up.
ALTER TABLE "Attendance" ADD COLUMN "followedUpAt" TIMESTAMPTZ(3);
