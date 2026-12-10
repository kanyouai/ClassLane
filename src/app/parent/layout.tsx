import { requireRoleShell } from "@/lib/layout-data";
import { AppShell } from "@/components/shell/app-shell";

export default async function ParentLayout({ children }: { children: React.ReactNode }) {
  const { user, notifications } = await requireRoleShell("PARENT");
  return (
    <AppShell role="PARENT" name={user.name} email={user.email} notifications={notifications}>
      {children}
    </AppShell>
  );
}
