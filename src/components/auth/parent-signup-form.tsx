"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { parentSignupAction } from "@/lib/actions/auth";
import { Input, Field, FormError } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" size="lg" disabled={pending}>
      {pending ? "Creating account..." : "Create account"}
    </Button>
  );
}

export function ParentSignupForm() {
  const [state, formAction] = useActionState(parentSignupAction, undefined);

  return (
    <form action={formAction} className="space-y-4">
      <FormError message={state?.error} />
      <Field label="Your full name" htmlFor="name">
        <Input id="name" name="name" required autoComplete="name" placeholder="Jane Doe" />
      </Field>
      <Field label="Your email" htmlFor="email">
        <Input id="email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" />
      </Field>
      <Field label="Password" htmlFor="password" hint="At least 8 characters.">
        <Input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" />
      </Field>
      <div className="border-t border-border pt-4 mt-2">
        <p className="text-sm font-medium text-foreground mb-3">Link your child</p>
        <div className="space-y-4">
          <Field label="Child's Student ID" htmlFor="studentCode" hint="e.g. STU-2026-0001">
            <Input id="studentCode" name="studentCode" required placeholder="STU-2026-0001" />
          </Field>
          <Field label="Child's full name" htmlFor="studentName" hint="Must match the name on file exactly.">
            <Input id="studentName" name="studentName" required placeholder="Ahmed Mohamed" />
          </Field>
        </div>
      </div>
      <SubmitButton />
    </form>
  );
}
