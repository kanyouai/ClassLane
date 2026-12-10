"use client";

import { Menu, Search } from "lucide-react";
import type { Role } from "@prisma/client";
import { LogoWordmark } from "@/components/brand/logo";
import { useSidebar } from "@/components/shell/sidebar-context";
import { NotificationsMenu } from "@/components/shell/notifications-menu";
import { UserMenu } from "@/components/shell/user-menu";

type NotificationItem = {
  id: number;
  title: string;
  body: string | null;
  link: string | null;
  isRead: boolean;
  createdAt: Date;
};

export function Topbar({
  name,
  email,
  role,
  settingsHref,
  notifications,
}: {
  name: string;
  email: string;
  role: Role;
  settingsHref: string;
  notifications: NotificationItem[];
}) {
  const { open, setOpen } = useSidebar();

  return (
    <header className="h-16 shrink-0 border-b border-border bg-surface flex items-center gap-3 px-4 md:px-6">
      <button
        onClick={() => setOpen(true)}
        className="md:hidden p-2 -ml-2 rounded-lg text-muted hover:bg-background"
        aria-label="Open menu"
        aria-expanded={open}
      >
        <Menu className="h-5 w-5" />
      </button>

      <LogoWordmark size={29} compact className="md:hidden" />

      <div className="flex-1 max-w-md hidden sm:block">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
          <input
            type="search"
            placeholder="Search students, classes..."
            className="w-full h-9 rounded-lg border border-border bg-background pl-9 pr-3 text-sm placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-1.5">
        <NotificationsMenu notifications={notifications} />
        <UserMenu name={name} email={email} role={role} settingsHref={settingsHref} />
      </div>
    </header>
  );
}
