"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { createTicketAction } from "@/lib/actions/tickets";
import { Input, Select, Textarea, Field, FormError } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Submitting..." : "Open ticket"}
    </Button>
  );
}

export function NewTicketForm({ students }: { students?: { id: number; name: string }[] }) {
  const [state, formAction] = useActionState(createTicketAction, undefined);

  return (
    <form action={formAction} className="space-y-4">
      <FormError message={state?.error} />
      {students && students.length > 0 && (
        <Field label="Regarding child" htmlFor="ticket-student">
          <Select id="ticket-student" name="studentId" defaultValue="">
            <option value="">Not specific to a child</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </Select>
        </Field>
      )}
      <Field label="Subject" htmlFor="ticket-subject">
        <Input id="ticket-subject" name="subject" required placeholder="Cannot access recording" />
      </Field>
      <Field label="Category" htmlFor="ticket-category">
        <Select id="ticket-category" name="category" defaultValue="GENERAL">
          <option value="GENERAL">General</option>
          <option value="TECHNICAL">Technical</option>
          <option value="BILLING">Billing</option>
          <option value="ACADEMIC">Academic</option>
          <option value="RECORDING_ISSUE">Recording Issue</option>
          <option value="OTHER">Other</option>
        </Select>
      </Field>
      <Field label="Describe the issue" htmlFor="ticket-message">
        <Textarea id="ticket-message" name="message" required rows={4} />
      </Field>
      <SubmitButton />
    </form>
  );
}
