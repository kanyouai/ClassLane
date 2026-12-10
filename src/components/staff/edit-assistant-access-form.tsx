"use client";

import { useActionState } from "react";
import type { ActionState } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form";
import { AssistantSubjectFields } from "@/components/staff/assistant-subject-fields";

export function EditAssistantAccessForm({
  action,
  subjects,
  selected,
  previousClasses,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  subjects: string[];
  selected: string[];
  previousClasses: string[];
}) {
  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <form action={formAction} className="space-y-3">
      <FormError message={state?.error} />
      {state?.success && <p role="status" className="text-sm text-success">{state.success}</p>}
      {previousClasses.length > 0 && (
        <p className="text-xs text-muted">
          Saving replaces individual class assignments ({previousClasses.join(", ")}) with the selected subjects.
        </p>
      )}
      <AssistantSubjectFields key={JSON.stringify(selected)} subjects={subjects} selected={selected} />
      <Button type="submit" size="sm" disabled={pending}>{pending ? "Saving..." : "Save access"}</Button>
    </form>
  );
}
