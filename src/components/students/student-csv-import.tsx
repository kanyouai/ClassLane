"use client";

import { useActionState, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { importStudentCsv } from "@/lib/actions/student-import";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/form";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";

function ImportActions({ text }: { text: string }) {
  const [state, act, pending] = useActionState(importStudentCsv, undefined);
  const ready = state?.rows?.filter((row) => !row.error).length ?? 0;

  if (state?.imported) {
    return (
      <div className="space-y-3">
        <p role="status" className="font-medium">{state.imported.length} student accounts created.</p>
        <p className="text-sm text-muted">Share these temporary passwords privately. Each student chooses a new password at first sign-in.</p>
        <Table>
          <THead><TR><TH>Name</TH><TH>Email</TH><TH>Student ID</TH><TH>Temporary password</TH></TR></THead>
          <TBody>{state.imported.map((student) => (
            <TR key={student.email}><TD>{student.name}</TD><TD>{student.email}</TD><TD>{student.studentCode}</TD>
              <TD className="font-mono">{student.temporaryPassword}</TD></TR>
          ))}</TBody>
        </Table>
      </div>
    );
  }

  return (
    <form action={act} className="space-y-4">
      <input type="hidden" name="csv" value={text} />
      <input type="hidden" name="digest" value={state?.digest ?? ""} />
      <FormError message={state?.error} />
      {state?.rows && (
        <div className="space-y-2">
          <p role="status" className="text-sm font-medium">{ready} ready · {state.rows.length - ready} to skip</p>
          <Table>
            <THead><TR><TH>Row</TH><TH>Name</TH><TH>Email</TH><TH>Check</TH></TR></THead>
            <TBody>{state.rows.map((row) => (
              <TR key={row.row}><TD>{row.row}</TD><TD>{row.name}</TD><TD>{row.email}</TD><TD>{row.error ?? "Ready"}</TD></TR>
            ))}</TBody>
          </Table>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" name="operation" value="preview" variant={state?.digest ? "outline" : "primary"} disabled={pending}>
          {pending ? "Checking…" : "Preview students"}
        </Button>
        {Boolean(state?.digest && ready) && (
          <Button type="submit" name="operation" value="import" disabled={pending}>Import {ready} {ready === 1 ? "student" : "students"}</Button>
        )}
      </div>
    </form>
  );
}

export function StudentCsvImport() {
  const [selection, setSelection] = useState<{ id: number; text: string }>();
  const [error, setError] = useState<string>();
  const selectionId = useRef(0);

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    const id = ++selectionId.current;
    setSelection(undefined);
    setError(undefined);
    if (!file) return;
    if (file.size > 96 * 1024) {
      setError("Choose a CSV smaller than 96 KB.");
      return;
    }
    try {
      const text = await file.text();
      if (id === selectionId.current) setSelection({ id, text });
    } catch {
      if (id === selectionId.current) setError("Could not open the selected file.");
    }
  }

  return (
    <div className="space-y-4">
      <Field label="Student CSV" htmlFor="student-csv" hint="Use name and email, with optional grade, phone and fee_amount columns. Up to 60 students per file.">
        <Input id="student-csv" type="file" accept=".csv,text/csv" className="h-auto py-2" onChange={choose} />
      </Field>
      <FormError message={error} />
      {selection && <ImportActions key={selection.id} text={selection.text} />}
    </div>
  );
}
