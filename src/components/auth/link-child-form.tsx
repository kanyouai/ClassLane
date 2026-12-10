"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { linkChildAction } from "@/lib/actions/auth";
import { Input, Field, FormError } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? "Linking..." : "Link child"}
    </Button>
  );
}

export function LinkChildForm() {
  const [state, formAction] = useActionState(linkChildAction, undefined);

  return (
    <form action={formAction} className="space-y-3">
      <FormError message={state?.error} />
      {state?.success && <p className="text-sm text-success">{state.success}</p>}
      <Field label="Student ID" htmlFor="link-student-code" hint="e.g. STU-2026-0001">
        <Input id="link-student-code" name="studentCode" required />
      </Field>
      <Field label="Student's full name" htmlFor="link-student-name">
        <Input id="link-student-name" name="studentName" required />
      </Field>
      <SubmitButton />
    </form>
  );
}
