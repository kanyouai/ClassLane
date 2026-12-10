import { parseArgs } from "node:util";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { generateTempPassword } from "../src/lib/passwords";

const firstAdmin = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254).toLowerCase(),
});

async function main() {
  const { values } = parseArgs({ options: { name: { type: "string" }, email: { type: "string" } } });
  const account = firstAdmin.safeParse(values);
  if (!account.success) {
    console.error('Usage: npm run db:bootstrap-admin -- --name "University Admin" --email admin@university.example');
    return 1;
  }

  const prisma = new PrismaClient();
  try {
    const temporaryPassword = generateTempPassword(20);
    const passwordHash = await bcrypt.hash(temporaryPassword, 12);
    const created = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(166950, 2)::text AS locked`;
      if (await tx.user.count()) return false;
      await tx.user.create({
        data: { ...account.data, role: "ADMIN", passwordHash, mustChangePassword: true },
      });
      return true;
    });

    if (!created) {
      console.error("This database already has accounts. An administrator can invite another admin from Settings.");
      return 1;
    }

    console.log(`Created administrator ${account.data.email}`);
    console.log(`Temporary password: ${temporaryPassword}`);
    console.log("Sign in and choose a new password.");
    return 0;
  } finally {
    await prisma.$disconnect();
  }
}

main()
  .then((status) => { process.exitCode = status; })
  .catch(() => {
    console.error("Could not create the administrator. Check the command, database connection, and migrations.");
    process.exitCode = 1;
  });
