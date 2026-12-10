"use client";

import * as React from "react";
import { Sparkles, X } from "lucide-react";
import { AiChat } from "@/components/ai/ai-chat";

export function AiFab({ examples }: { examples: string[] }) {
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-40 h-14 w-14 rounded-full bg-secondary text-white shadow-lg flex items-center justify-center hover:opacity-90 transition-opacity"
        aria-label="Open ClassLane AI"
      >
        <Sparkles className="h-6 w-6" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="fixed inset-0 bg-black/30" onClick={() => setOpen(false)} aria-hidden />
          <div className="relative w-full max-w-sm bg-surface border-l border-border flex flex-col shadow-2xl">
            <div className="h-14 shrink-0 flex items-center justify-between px-4 border-b border-border">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4.5 w-4.5 text-secondary" />
                <span className="font-semibold text-sm text-foreground">ClassLane AI</span>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-md text-muted hover:bg-background"
                aria-label="Close"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
            <div className="flex-1 min-h-0">
              <AiChat examples={examples} compact />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
