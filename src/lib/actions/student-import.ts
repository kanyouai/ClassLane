"use server";

import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { getSessionUser } from "@/lib/current-user";
import { reserveStudentCodes } from "@/lib/ids";
import { prisma } from "@/lib/prisma";
import { readStudentCsv, type StudentCsvRow } from "@/lib/student-csv";
import { createStudentRecord, studentTemporaryCredentials } from "@/lib/student-invites";

export type StudentImportState = {
  error?: string;
  digest?: string;
  rows?: Omit<StudentCsvRow, "student">[];
  imported?: { name: string; email: string; studentCode: string; temporaryPassword: string }[];
} | undefined;

export async function importStudentCsv(_state: StudentImportState, form: FormData): Promise<StudentImportState> {
  const user = await getSessionUser();
  if (user?.role !== "ADMIN") return { error: "Not authorized." };
  const csv = form.get("csv");
  const operation = form.get("operation");
  if (typeof csv !== "string" || (operation !== "preview" && operation !== "import")) {
    return { error: "Choose a student CSV." };
  }

  let parsed: StudentCsvRow[];
  try {
    parsed = readStudentCsv(csv);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not read the CSV." };
  }

  const digest = createHash("sha256").update(csv).digest("hex");
  const applicants = parsed.flatMap(({ student }) => student ? [student] : []);
  const existing = await prisma.user.findMany({
    where: { email: { in: applicants.map(({ email }) => email), mode: "insensitive" } }, select: { email: true },
  });
  const already = new Set(existing.map(({ email }) => email.toLowerCase()));
  const rows = parsed.map(({ row, name, email, error, student }) => ({
    row, name, email, error: error ?? (student && already.has(student.email) ? "Email already exists." : undefined),
  }));
  if (operation === "preview") return { digest, rows };
  if (form.get("digest") !== digest) return { error: "Preview this file before importing." };

  const ready = applicants.filter(({ email }) => !already.has(email));
  if (!ready.length) return { digest, rows, error: "No students are ready to import." };

  const credentials = await Promise.all(ready.map(() => studentTemporaryCredentials()));
  try {
    const imported = await prisma.$transaction(async (tx) => {
      const codes = await reserveStudentCodes(tx, ready.length);
      const changed = await tx.user.findMany({
        where: { email: { in: ready.map(({ email }) => email), mode: "insensitive" } }, select: { email: true },
      });
      const duplicates = new Set(changed.map(({ email }) => email.toLowerCase()));
      const result = [];
      for (const [i, person] of ready.entries()) {
        if (duplicates.has(person.email)) continue;
        await createStudentRecord(tx, person, codes[i], credentials[i].passwordHash);
        result.push({ name: person.name, email: person.email, studentCode: codes[i], temporaryPassword: credentials[i].temporaryPassword });
      }
      return result;
    }, { timeout: 20_000 });
    if (!imported.length) return { error: "These students already exist. Preview the file again." };
    revalidatePath("/students");
    return { imported };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: "The roster changed during import. Preview the file again." };
    }
    throw error;
  }
}
