"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/lib/actions/auth";
import { Input, Field, FormError } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { AssistantSubjectFields } from "@/components/staff/assistant-subject-fields";

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? "Creating..." : label}
    </Button>
  );
}

export function CreateStaffForm({
  action,
  showSubject,
  assistantSubjects,
  hidePhone,
  permalink,
  submitLabel,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  showSubject?: boolean;
  assistantSubjects?: string[];
  hidePhone?: boolean;
  permalink?: string;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, undefined, permalink);

  return (
    <form action={formAction} className="space-y-3">
      <FormError message={state?.error} />
      {state?.success && (
        <div className="rounded-lg bg-success/10 border border-success/30 text-success text-sm px-3 py-2">
          {state.success}
        </div>
      )}
      <Field label="Full name" htmlFor="name">
        <Input id="name" name="name" required />
      </Field>
      <Field label="Email" htmlFor="email">
        <Input id="email" name="email" type="email" required />
      </Field>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {showSubject && (
          <Field label="Subject specialty" htmlFor="subject">
            <Input id="subject" name="subject" placeholder="Mathematics" />
          </Field>
        )}
        {!hidePhone && <Field label="Phone" htmlFor="phone">
          <Input id="phone" name="phone" />
        </Field>}
      </div>
      {assistantSubjects && <AssistantSubjectFields subjects={assistantSubjects} />}
      <SubmitButton label={submitLabel} />
    </form>
  );
}
