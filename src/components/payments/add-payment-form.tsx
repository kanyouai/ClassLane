"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { recordPaymentAction } from "@/lib/actions/payments";
import { Input, Select, Field, FormError } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? "Saving..." : "Record payment"}
    </Button>
  );
}

export function AddPaymentForm({ studentId }: { studentId: number }) {
  const [state, formAction] = useActionState(recordPaymentAction, undefined);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="studentId" value={studentId} />
      <FormError message={state?.error} />
      {state?.success && <p className="text-sm text-success">{state.success}</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Amount" htmlFor="amount">
          <Input id="amount" name="amount" type="number" min="0.01" step="0.01" required />
        </Field>
        <Field label="Method" htmlFor="method">
          <Select id="method" name="method" defaultValue="CASH">
            <option value="CASH">Cash</option>
            <option value="TRANSFER">Transfer</option>
            <option value="CARD">Card</option>
            <option value="OTHER">Other</option>
          </Select>
        </Field>
      </div>
      <Field label="Note (optional)" htmlFor="note">
        <Input id="note" name="note" placeholder="e.g. Term 2 fee" />
      </Field>
      <SubmitButton />
    </form>
  );
}
