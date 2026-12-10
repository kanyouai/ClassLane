"use client";

import { useActionState } from "react";
import type { ReactNode } from "react";
import type { ActionState } from "@/lib/actions/auth";
import { FormError } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

export function CampusActionForm({
  action, label, children, variant = "primary",
}: {
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
  label: string;
  children?: ReactNode;
  variant?: "primary" | "outline";
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="space-y-2">
      {children}
      <FormError message={state?.error} />
      {state?.success && <p role="status" className="text-sm text-success">{state.success}</p>}
      <Button type="submit" size="sm" variant={variant} disabled={pending}>{pending ? "Saving…" : label}</Button>
    </form>
  );
}
