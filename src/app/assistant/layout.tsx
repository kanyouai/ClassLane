import { requireRoleShell } from "@/lib/layout-data";
import { AppShell } from "@/components/shell/app-shell";

export default async function AssistantLayout({ children }: { children: React.ReactNode }) {
  const { user, notifications } = await requireRoleShell("ASSISTANT");
  return (
    <AppShell role="ASSISTANT" name={user.name} email={user.email} notifications={notifications}>
      {children}
    </AppShell>
  );
}
