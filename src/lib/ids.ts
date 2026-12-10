import type { Prisma } from "@prisma/client";

export async function reserveStudentCodes(tx: Prisma.TransactionClient, amount: number): Promise<string[]> {
  await tx.$queryRaw`SELECT pg_advisory_xact_lock(166950, 2)::text AS locked`;
  const prefix = `STU-${new Date().getFullYear()}-`;
  const codes = await tx.student.findMany({ where: { studentCode: { startsWith: prefix } }, select: { studentCode: true } });
  const last = codes.reduce((max, { studentCode }) => {
    const suffix = studentCode.slice(prefix.length);
    const number = /^\d{1,14}$/.test(suffix) ? Number(suffix) : 0;
    return Math.max(max, number);
  }, 0);
  return Array.from({ length: amount }, (_, i) => prefix + String(last + i + 1).padStart(4, "0"));
}
