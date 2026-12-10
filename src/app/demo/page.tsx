import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LogoWordmark } from "@/components/brand/logo";
import { LearningHistory } from "@/components/campus/learning-history";
import { UpcomingSessions } from "@/components/campus/upcoming-sessions";
import { PageHeader } from "@/components/ui/page-header";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Fictional demo" };
export const dynamic = "force-dynamic";

export default async function DemoPage() {
  if (process.env.CLASSLANE_PUBLIC_DEMO !== "true") notFound();

  const sample = await prisma.student.findFirst({
    where: {
      studentCode: "MAPLE-001",
      status: "ACTIVE",
      user: { email: "ari.student@maple.test", role: "STUDENT", status: "ACTIVE" },
    },
    select: { id: true, userId: true },
  });
  if (!sample) notFound();

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-6 sm:px-8">
      <header className="mb-8 flex items-center justify-between gap-4 border-b border-border pb-4">
        <Link href="/" className="min-w-0 rounded-lg"><LogoWordmark /></Link>
        <Link href="/login" className="shrink-0 text-sm font-medium text-primary hover:underline">Sign in</Link>
      </header>
      <main>
        <PageHeader title="Maple Academy demo" description="Explore a fictional student’s timetable, attendance, and published results in this read-only preview." />
        <div className="grid gap-6 lg:grid-cols-2">
          <UpcomingSessions actorId={sample.userId} studentId={sample.id} showLinks={false} limit={4} />
          <LearningHistory actorId={sample.userId} studentId={sample.id} limit={4} />
        </div>
      </main>
    </div>
  );
}
