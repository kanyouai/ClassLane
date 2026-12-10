"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { addMistakeAction } from "@/lib/actions/mistakes";
import { Input, Select, Textarea, Field, FormError } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? "Saving..." : "Add mistake"}
    </Button>
  );
}

export function AddMistakeForm({
  classId,
  students,
}: {
  classId: number;
  students: { id: number; name: string }[];
}) {
  const [state, formAction] = useActionState(addMistakeAction, undefined);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="classId" value={classId} />
      <FormError message={state?.error} />
      {state?.success && <p className="text-sm text-success">{state.success}</p>}
      <Field label="Student" htmlFor="mistake-student">
        <Select id="mistake-student" name="studentId" required defaultValue="">
          <option value="" disabled>
            Select student
          </option>
          {students.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Topic" htmlFor="mistake-topic">
        <Input id="mistake-topic" name="topic" required placeholder="Quadratic equations" />
      </Field>
      <Field label="Description" htmlFor="mistake-description">
        <Textarea id="mistake-description" name="description" required rows={2} />
      </Field>
      <Field label="Severity" htmlFor="mistake-severity">
        <Select id="mistake-severity" name="severity" defaultValue="LOW">
          <option value="LOW">Low</option>
          <option value="MEDIUM">Medium</option>
          <option value="HIGH">High</option>
        </Select>
      </Field>
      <SubmitButton />
    </form>
  );
}
