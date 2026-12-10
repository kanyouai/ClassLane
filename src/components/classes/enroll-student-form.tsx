"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { enrollStudentAction } from "@/lib/actions/classes";
import { Select, Field, FormError } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? "Enrolling..." : "Enroll"}
    </Button>
  );
}

export function EnrollStudentForm({
  classId,
  students,
}: {
  classId: number;
  students: { id: number; name: string; studentCode: string }[];
}) {
  const [state, formAction] = useActionState(enrollStudentAction, undefined);

  if (students.length === 0) {
    return <p className="text-sm text-muted">All students are already enrolled in this class.</p>;
  }

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="classId" value={classId} />
      <div className="flex-1 min-w-48">
        <FormError message={state?.error} />
        {state?.success && <p className="text-sm text-success mb-2">{state.success}</p>}
        <Field label="Student" htmlFor="enroll-student">
          <Select id="enroll-student" name="studentId" required defaultValue="">
            <option value="" disabled>
              Select student
            </option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.studentCode})
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <SubmitButton />
    </form>
  );
}
