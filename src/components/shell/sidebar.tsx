"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { X, ChevronsLeft, ChevronsRight } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useSidebar } from "@/components/shell/sidebar-context";
import { LogoMark, LogoWordmark } from "@/components/brand/logo";

export type RenderedNavItem = { href: string; label: string; icon: ReactNode };

function NavLinks({
  items,
  collapsed,
  onNavigate,
}: {
  items: RenderedNavItem[];
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main navigation" className="flex-1 overflow-y-auto overflow-x-hidden py-4 px-3 space-y-0.5">
      {items.map((item) => {
        const active = pathname === item.href || pathname.startsWith(item.href + "/");
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            title={collapsed ? item.label : undefined}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              collapsed && "justify-center px-0",
              active
                ? "bg-[var(--sidebar-active-bg)] text-[var(--sidebar-active-fg)]"
                : "text-[var(--sidebar-fg)] hover:bg-white/5 hover:text-[var(--sidebar-fg-hover)]"
            )}
          >
            {item.icon}
            {!collapsed && <span className="truncate">{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

function Brand({ collapsed }: { collapsed?: boolean }) {
  return (
    <div className={cn("h-16 shrink-0 flex items-center px-4 border-b border-sidebar-border", collapsed && "justify-center px-0")}>
      {collapsed ? <LogoMark size={35} /> : <LogoWordmark size={38} inverse />}
    </div>
  );
}

function CollapseToggle({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  return (
    <div
      className={cn(
        "h-10 flex items-center border-b border-[var(--sidebar-border)] px-3",
        collapsed ? "justify-center" : "justify-end"
      )}
    >
      <button
        onClick={onToggle}
        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        className="p-1.5 rounded-md text-[var(--sidebar-fg)] hover:bg-white/5 hover:text-[var(--sidebar-fg-hover)] transition-colors"
      >
        {collapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
      </button>
    </div>
  );
}

export function Sidebar({ items }: { items: RenderedNavItem[] }) {
  const { open, setOpen, collapsed, toggleCollapsed } = useSidebar();

  return (
    <>
      <aside
        className={cn(
          "hidden md:flex md:flex-col shrink-0 bg-[var(--sidebar-bg)] border-r border-[var(--sidebar-border)] transition-[width] duration-200",
          collapsed ? "md:w-[68px]" : "md:w-64"
        )}
      >
        <Brand collapsed={collapsed} />
        <CollapseToggle collapsed={collapsed} onToggle={toggleCollapsed} />
        <NavLinks items={items} collapsed={collapsed} />
      </aside>

      {open && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <aside className="relative flex flex-col w-72 max-w-[80%] bg-sidebar-bg border-r border-sidebar-border">
            <div className="flex items-center justify-between border-b border-sidebar-border [&>div]:border-0">
              <Brand />
              <button
                onClick={() => setOpen(false)}
                className="mr-4 p-1.5 rounded-md text-[var(--sidebar-fg)] hover:bg-white/5"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <NavLinks items={items} onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}
    </>
  );
}
