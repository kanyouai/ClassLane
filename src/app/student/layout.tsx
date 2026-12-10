import { requireRoleShell } from "@/lib/layout-data";
import { AppShell } from "@/components/shell/app-shell";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const { user, notifications } = await requireRoleShell("STUDENT");
  return (
    <AppShell role="STUDENT" name={user.name} email={user.email} notifications={notifications}>
      {children}
    </AppShell>
  );
}
