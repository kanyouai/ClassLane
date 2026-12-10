import { requireRoleShell } from "@/lib/layout-data";
import { AppShell } from "@/components/shell/app-shell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, notifications } = await requireRoleShell("ADMIN");
  return (
    <AppShell role="ADMIN" name={user.name} email={user.email} notifications={notifications}>
      {children}
    </AppShell>
  );
}
