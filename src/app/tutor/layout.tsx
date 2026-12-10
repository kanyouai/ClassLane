import { requireRoleShell } from "@/lib/layout-data";
import { AppShell } from "@/components/shell/app-shell";

export default async function TutorLayout({ children }: { children: React.ReactNode }) {
  const { user, notifications } = await requireRoleShell("TUTOR");
  return (
    <AppShell role="TUTOR" name={user.name} email={user.email} notifications={notifications}>
      {children}
    </AppShell>
  );
}
