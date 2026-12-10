"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { replyTicketAction } from "@/lib/actions/tickets";
import { Textarea, FormError } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? "Sending..." : "Reply"}
    </Button>
  );
}

export function TicketReplyForm({ ticketId }: { ticketId: number }) {
  const [state, formAction] = useActionState(replyTicketAction, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.success) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-2">
      <input type="hidden" name="ticketId" value={ticketId} />
      <FormError message={state?.error} />
      <Textarea name="message" required rows={3} placeholder="Write a reply..." />
      <SubmitButton />
    </form>
  );
}
