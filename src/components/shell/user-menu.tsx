"use client";

import * as React from "react";
import Link from "next/link";
import { LogOut, Settings } from "lucide-react";
import { initials, cn } from "@/lib/utils";
import { signOutAction } from "@/lib/actions/auth";
import { ROLE_LABEL } from "@/lib/roles";
import type { Role } from "@prisma/client";

export function UserMenu({
  name,
  email,
  role,
  settingsHref,
}: {
  name: string;
  email: string;
  role: Role;
  settingsHref: string;
}) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-background transition-colors"
      >
        <div className="h-8 w-8 rounded-full bg-secondary text-white text-xs font-semibold flex items-center justify-center shrink-0">
          {initials(name) || "?"}
        </div>
        <div className="hidden sm:block text-left">
          <p className="text-sm font-medium text-foreground leading-tight">{name}</p>
          <p className="text-xs text-muted leading-tight">{ROLE_LABEL[role]}</p>
        </div>
      </button>

      {open && (
        <div
          className={cn(
            "absolute right-0 mt-2 w-56 rounded-xl border border-border bg-surface shadow-lg z-50 py-1"
          )}
        >
          <div className="px-3 py-2 border-b border-border">
            <p className="text-sm font-medium text-foreground truncate">{name}</p>
            <p className="text-xs text-muted truncate">{email}</p>
          </div>
          <Link
            href={settingsHref}
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 px-3 py-2 text-sm text-foreground hover:bg-background"
          >
            <Settings className="h-4 w-4" /> Account settings
          </Link>
          <form action={signOutAction}>
            <button
              type="submit"
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-danger hover:bg-danger/10"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
