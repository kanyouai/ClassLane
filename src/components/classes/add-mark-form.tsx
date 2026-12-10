"use client";

import { useActionState, useId } from "react";
import { useFormStatus } from "react-dom";
import { addMarkAction } from "@/lib/actions/marks";
import { Input, Select, Field, FormError } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? "Saving..." : "Save draft"}
    </Button>
  );
}

export function AddMarkForm({
  classId,
  students,
  draft,
}: {
  classId: number;
  students: { id: number; name: string }[];
  draft?: { id: number; title: string; score: number; maxScore: number };
}) {
  const [state, formAction] = useActionState(addMarkAction, undefined);
  const id = useId();

  if (!students.length) return <p className="text-sm text-muted">Enroll an active student to record a result.</p>;

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="classId" value={classId} />
      {draft && <input type="hidden" name="draftId" value={draft.id} />}
      <FormError message={state?.error} />
      {state?.success && <p role="status" className="text-sm text-success">{state.success}</p>}
      <Field label="Student" htmlFor={`${id}-student`}>
        <Select id={`${id}-student`} name="studentId" required defaultValue={draft ? students[0].id : ""}>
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
      <Field label="Assessment title" htmlFor={`${id}-title`}>
        <Input id={`${id}-title`} name="title" required maxLength={100} defaultValue={draft?.title} />
      </Field>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Score" htmlFor={`${id}-score`}>
          <Input id={`${id}-score`} name="score" type="number" min="0" step="any" required defaultValue={draft?.score} />
        </Field>
        <Field label="Max score" htmlFor={`${id}-max`}>
          <Input id={`${id}-max`} name="maxScore" type="number" min="0.01" step="any" required defaultValue={draft?.maxScore ?? 100} />
        </Field>
      </div>
      <SubmitButton />
    </form>
  );
}
