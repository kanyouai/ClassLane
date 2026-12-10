import type { Role } from "@prisma/client";
import { SidebarProvider } from "@/components/shell/sidebar-context";
import { Sidebar } from "@/components/shell/sidebar";
import { Topbar } from "@/components/shell/topbar";
import { NAV_BY_ROLE } from "@/lib/nav";

type NotificationItem = {
  id: number;
  title: string;
  body: string | null;
  link: string | null;
  isRead: boolean;
  createdAt: Date;
};

export function AppShell({
  role,
  name,
  email,
  notifications,
  children,
}: {
  role: Role;
  name: string;
  email: string;
  notifications: NotificationItem[];
  children: React.ReactNode;
}) {
  return (
    <SidebarProvider>
      <div className="flex h-screen overflow-hidden bg-background">
        <Sidebar
          items={NAV_BY_ROLE[role].map((item) => ({
            href: item.href,
            label: item.label,
            icon: <item.icon className="h-4.5 w-4.5 shrink-0" />,
          }))}
        />
        <div className="flex-1 flex flex-col min-w-0">
          <Topbar name={name} email={email} role={role} settingsHref="/change-password" notifications={notifications} />
          <main className="flex-1 overflow-y-auto p-4 md:p-6">{children}</main>
        </div>
      </div>
    </SidebarProvider>
  );
}
