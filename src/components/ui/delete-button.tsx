"use client";

import type { ActionState } from "@/lib/actions/auth";

export function DeleteButton({
  action,
  id,
  confirmMessage = "Are you sure?",
  label = "Delete",
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  id: number;
  confirmMessage?: string;
  label?: string;
}) {
  return (
    <form
      action={async (formData) => {
        await action(undefined, formData);
      }}
      onSubmit={(e) => {
        if (!confirm(confirmMessage)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="text-danger text-xs hover:underline">
        {label}
      </button>
    </form>
  );
}
