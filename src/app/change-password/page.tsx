import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/current-user";
import { ROLE_HOME } from "@/lib/roles";
import { ChangePasswordForm } from "@/components/auth/change-password-form";
import { LogoWordmark } from "@/components/brand/logo";

export const metadata: Metadata = { title: "Change password" };

export default async function ChangePasswordPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <main className="min-h-dvh flex items-center justify-center bg-background px-4 py-6">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <LogoWordmark size={44} className="mb-6" />
          <h1 className="text-center text-2xl font-bold tracking-tight">
            {user.mustChangePassword ? "Set a new password" : "Change password"}
          </h1>
          {user.mustChangePassword && (
            <p className="text-sm text-muted mt-1 text-center">
              For security, please set your own password before continuing.
            </p>
          )}
        </div>
        <div className="bg-surface border border-border rounded-2xl shadow-sm p-6">
          <ChangePasswordForm />
        </div>
        {!user.mustChangePassword && (
          <p className="text-sm text-muted text-center mt-4">
            <Link href={ROLE_HOME[user.role]} className="text-primary hover:underline">
              Back to dashboard
            </Link>
          </p>
        )}
      </div>
    </main>
  );
}
