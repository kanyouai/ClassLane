"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { createStudentAction } from "@/lib/actions/students";
import { Input, Field, FormError } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Creating..." : "Create student"}
    </Button>
  );
}

export function CreateStudentForm() {
  const [state, formAction] = useActionState(createStudentAction, undefined);

  return (
    <Card className="max-w-xl">
      <CardContent>
        <form action={formAction} className="space-y-4">
          <FormError message={state?.error} />
          {state?.success && (
            <div className="rounded-lg bg-success/10 border border-success/30 text-success text-sm px-3 py-2">
              {state.success}
            </div>
          )}
          <Field label="Full name" htmlFor="name">
            <Input id="name" name="name" required placeholder="Ahmed Mohamed" />
          </Field>
          <Field label="Email" htmlFor="email" hint="Used for student login.">
            <Input id="email" name="email" type="email" required placeholder="student@example.com" />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Grade / level" htmlFor="grade">
              <Input id="grade" name="grade" placeholder="Grade 8" />
            </Field>
            <Field label="Phone" htmlFor="phone">
              <Input id="phone" name="phone" placeholder="+1 555 0100" />
            </Field>
          </div>
          <Field label="Fee amount" htmlFor="feeAmount" hint="Total amount owed for the current term.">
            <Input id="feeAmount" name="feeAmount" type="number" min="0" step="0.01" defaultValue="0" />
          </Field>
          <SubmitButton />
        </form>
      </CardContent>
    </Card>
  );
}
