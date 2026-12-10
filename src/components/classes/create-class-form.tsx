"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { createClassAction } from "@/lib/actions/classes";
import { Input, Select, Field, FormError } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? "Creating..." : "Create class"}
    </Button>
  );
}

export function CreateClassForm({ tutors }: { tutors: { id: number; name: string }[] }) {
  const [state, formAction] = useActionState(createClassAction, undefined);

  return (
    <form action={formAction} className="space-y-3">
      <FormError message={state?.error} />
      {state?.success && <p className="text-sm text-success">{state.success}</p>}
      <Field label="Class name" htmlFor="class-name">
        <Input id="class-name" name="name" required placeholder="Mathematics Grade 8" />
      </Field>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Subject" htmlFor="class-subject">
          <Input id="class-subject" name="subject" required placeholder="Mathematics" />
        </Field>
        <Field label="Grade level" htmlFor="class-grade">
          <Input id="class-grade" name="gradeLevel" placeholder="Grade 8" />
        </Field>
      </div>
      <Field label="Tutor" htmlFor="class-tutor">
        <Select id="class-tutor" name="tutorId" defaultValue="">
          <option value="">Unassigned</option>
          {tutors.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </Select>
      </Field>
      <SubmitButton />
    </form>
  );
}
