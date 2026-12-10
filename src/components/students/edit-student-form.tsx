"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { updateStudentAction } from "@/lib/actions/students";
import { Input, Select, Field, FormError } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? "Saving..." : "Save changes"}
    </Button>
  );
}

export function EditStudentForm({
  studentId,
  grade,
  phone,
  feeAmount,
  status,
}: {
  studentId: number;
  grade: string | null;
  phone: string | null;
  feeAmount: number;
  status: string;
}) {
  const [state, formAction] = useActionState(updateStudentAction, undefined);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="id" value={studentId} />
      <FormError message={state?.error} />
      {state?.success && <p className="text-sm text-success">{state.success}</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Grade / level" htmlFor="grade">
          <Input id="grade" name="grade" defaultValue={grade ?? ""} />
        </Field>
        <Field label="Phone" htmlFor="phone">
          <Input id="phone" name="phone" defaultValue={phone ?? ""} />
        </Field>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Fee amount" htmlFor="feeAmount">
          <Input id="feeAmount" name="feeAmount" type="number" min="0" step="0.01" defaultValue={feeAmount} />
        </Field>
        <Field label="Status" htmlFor="status">
          <Select id="status" name="status" defaultValue={status}>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </Select>
        </Field>
      </div>
      <SubmitButton />
    </form>
  );
}
