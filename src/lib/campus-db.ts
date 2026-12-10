import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

/** Pass the authenticated account ID. The policy derives role and scope from Postgres. */
export function campusDb<T>(userId: number, query: (tx: Prisma.TransactionClient) => Promise<T>) {
  return prisma.$transaction(async (tx) => {
    const [configured] = await tx.$queryRaw<{ actor: string }[]>`
      SELECT set_config('spark.actor_id', ${String(userId)}, true) AS actor
      WHERE row_security_active('"Mark"') AND row_security_active('"Attendance"')
        AND row_security_active('"ClassSession"')
    `;
    if (!configured) throw new Error("Campus requires an application connection subject to row-level security.");
    return query(tx);
  });
}

export function campusId(value: string | number | null | undefined): number | null {
  if (!/^[1-9]\d{0,9}$/.test(String(value))) return null;
  const id = Number(value);
  return id <= 2_147_483_647 ? id : null;
}
