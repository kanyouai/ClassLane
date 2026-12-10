"use client";

import { Button } from "@/components/ui/button";

export default function CampusError({ reset }: { reset: () => void }) {
  return (
    <div role="alert" className="space-y-3 p-6">
      <h1 className="font-semibold">This page couldn’t load</h1>
      <p className="text-sm text-muted">Try again. Contact your academy if the problem continues.</p>
      <Button type="button" onClick={reset}>Try again</Button>
    </div>
  );
}
