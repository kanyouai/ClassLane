import { studentInviteSchema, type StudentInvite } from "@/lib/student-invites";

const MAX_ROWS = 60;
export const STUDENT_CSV_LIMIT_BYTES = 96 * 1024;
const columns = ["name", "email", "grade", "phone", "fee_amount"];

export type StudentCsvRow = {
  row: number;
  name: string;
  email: string;
  error?: string;
  student?: StudentInvite;
};

function csvRecords(raw: string): string[][] {
  const text = raw.replace(/^\uFEFF/, "");
  const records: string[][] = [];
  let record: string[] = [];
  let value = "";
  let quoted = false;
  let closedQuote = false;

  function field() {
    record.push(value);
    value = "";
    closedQuote = false;
  }

  function line() {
    field();
    if (record.some((cell) => cell.trim())) records.push(record);
    record = [];
  }

  for (let i = 0; i < text.length; i++) {
    const character = text[i];
    if (quoted) {
      if (character !== '"') value += character;
      else if (text[i + 1] === '"') { value += '"'; i++; }
      else { quoted = false; closedQuote = true; }
    } else if (character === ",") {
      field();
    } else if (character === "\n" || character === "\r") {
      if (character === "\r" && text[i + 1] === "\n") i++;
      line();
    } else if (closedQuote || (character === '"' && value !== "")) {
      throw new Error("Check the CSV quoting. Use double quotes around a field containing commas or line breaks.");
    } else if (character === '"') {
      quoted = true;
    } else {
      value += character;
    }
  }
  if (quoted) throw new Error("A quoted CSV field was left open.");
  line();
  return records;
}

export function readStudentCsv(raw: string): StudentCsvRow[] {
  if (Buffer.byteLength(raw) > STUDENT_CSV_LIMIT_BYTES) throw new Error("Choose a CSV smaller than 96 KB.");
  const [header, ...records] = csvRecords(raw);
  if (!header || !records.length) throw new Error("Add a header and at least one student.");
  if (records.length > MAX_ROWS) throw new Error(`Import up to ${MAX_ROWS} students at a time.`);
  const fields = header.map((name) => name.trim().toLowerCase());
  if (!fields.includes("name") || !fields.includes("email") ||
      fields.some((name) => !columns.includes(name)) || new Set(fields).size !== fields.length) {
    throw new Error("Use name and email, with optional grade, phone and fee_amount columns.");
  }

  const emails = new Set<string>();
  return records.map((record, index) => {
    const values = Object.fromEntries(fields.map((name, offset) => [name, record[offset]?.trim() ?? ""]));
    const row = { row: index + 2, name: values.name.slice(0, 160), email: values.email.toLowerCase().slice(0, 254) };
    if (record.length !== fields.length) return { ...row, error: "This row has a different number of columns from the header." };
    const valid = studentInviteSchema.safeParse({
      name: values.name, email: values.email, grade: values.grade, phone: values.phone, feeAmount: values.fee_amount || 0,
    });
    if (!valid.success) return { ...row, error: valid.error.issues[0]?.message ?? "Check the student details." };
    if (emails.has(valid.data.email)) return { ...row, error: "Duplicate email in this file." };
    emails.add(valid.data.email);
    return { ...row, student: valid.data };
  });
}
