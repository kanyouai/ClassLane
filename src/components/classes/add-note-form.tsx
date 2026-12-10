"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { addNoteAction } from "@/lib/actions/notes";
import { Input, Select, Textarea, Field, FormError } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? "Saving..." : "Add note"}
    </Button>
  );
}

export function AddNoteForm({
  classId,
  students,
}: {
  classId: number;
  students: { id: number; name: string }[];
}) {
  const [state, formAction] = useActionState(addNoteAction, undefined);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="classId" value={classId} />
      <FormError message={state?.error} />
      {state?.success && <p className="text-sm text-success">{state.success}</p>}
      <Field label="For" htmlFor="note-student">
        <Select id="note-student" name="studentId" defaultValue="">
          <option value="">Whole class</option>
          {students.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Title" htmlFor="note-title">
        <Input id="note-title" name="title" required placeholder="Practice for next lesson" />
      </Field>
      <Field label="Note" htmlFor="note-body">
        <Textarea id="note-body" name="body" required rows={3} />
      </Field>
      <SubmitButton />
    </form>
  );
}
