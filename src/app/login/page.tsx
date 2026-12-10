import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getPasswordSession } from "@/lib/current-user";
import { ROLE_HOME } from "@/lib/roles";
import { LoginForm } from "@/components/auth/login-form";
import { LogoWordmark } from "@/components/brand/logo";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  const sessionUser = await getPasswordSession();
  if (sessionUser) redirect(sessionUser.mustChangePassword ? "/change-password" : ROLE_HOME[sessionUser.role]);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-7xl items-center px-4 py-5 sm:px-8 sm:py-10">
      <div className="grid w-full overflow-hidden rounded-[1.75rem] border border-border bg-surface md:min-h-[34rem] md:grid-cols-[1fr_1fr]">
        <div className="brand-panel flex flex-col justify-between gap-10 p-6 sm:p-9 lg:p-12">
          <div>
            <Link href="/" className="inline-flex rounded-lg" aria-label="ClassLane by KanyouAI home">
              <LogoWordmark size={48} inverse />
            </Link>
          </div>
          <p className="hidden max-w-[13ch] pb-11 font-display text-[clamp(2.75rem,5.2vw,4.75rem)] leading-[0.96] font-extrabold tracking-[-0.055em] text-balance md:block">
            School operations for tutoring centres
          </p>
        </div>
        <div className="grid place-items-center p-6 sm:p-10 lg:p-14">
          <div className="w-full max-w-sm">
            <h1 className="mb-7 text-4xl font-extrabold tracking-tight">Sign in</h1>
            <LoginForm />
          </div>
        </div>
      </div>
    </main>
  );
}
