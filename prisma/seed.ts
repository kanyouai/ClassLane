import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const demoAccounts = [
  { name: "Maya Chen", email: "maya.admin@maple.test", role: "ADMIN" },
  { name: "Samir Vale", email: "samir.tutor@maple.test", role: "TUTOR" },
  { name: "Ari Finch", email: "ari.student@maple.test", role: "STUDENT" },
  { name: "Nia Hart", email: "nia.student@maple.test", role: "STUDENT" },
  { name: "Jules Finch", email: "jules.guardian@maple.test", role: "PARENT" },
] as const;

const databaseUrl = new URL(process.env.DATABASE_URL ?? "about:blank");
if (!["localhost", "127.0.0.1", "[::1]"].includes(databaseUrl.hostname) || databaseUrl.pathname !== "/spark_campus_pilot") {
  throw new Error("Demo seed requires the local spark_campus_pilot database.");
}
const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("CampusDemo-Only-2026!", 12);
  await prisma.$transaction(async (tx) => {
    if (await tx.user.count()) throw new Error("Demo seed requires an empty database.");
    const [admin, tutor, ari, nia, guardian] = await Promise.all(demoAccounts.map((account) =>
      tx.user.create({ data: { ...account, passwordHash }, select: { id: true } }),
    ));
    const tutorProfile = await tx.tutor.create({ data: { userId: tutor.id, subject: "Mathematics" } });
    const first = await tx.student.create({ data: { userId: ari.id, studentCode: "MAPLE-001", grade: "Year 8" } });
    const second = await tx.student.create({ data: { userId: nia.id, studentCode: "MAPLE-002", grade: "Year 8" } });
    const cls = await tx.class.create({ data: { name: "Maple Academy · Year 8 Mathematics", subject: "Mathematics", tutorId: tutorProfile.id } });
    await tx.enrollment.createMany({
      data: [first, second].map((student) => ({ classId: cls.id, studentId: student.id })),
    });
    await tx.parentStudent.create({ data: { parentUserId: guardian.id, studentId: first.id } });

    await tx.$queryRaw`SELECT set_config('spark.actor_id', ${String(admin.id)}, true)`;
    const tomorrow = new Date();
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
    tomorrow.setUTCHours(9, 0, 0, 0);
    await tx.classSession.create({
      data: {
        classId: cls.id, title: "Introduction to linear equations", startsAt: tomorrow,
        endsAt: new Date(tomorrow.getTime() + 3_600_000), location: "Maple Room 2",
      },
    });
  });
  console.log("Seeded fictional Maple Academy: 4 roles, 5 accounts, one class and one upcoming session.");
}

main()
  .catch((error: Error) => { console.error(error.message); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
