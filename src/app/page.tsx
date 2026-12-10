import { ArrowRight, CalendarDays, ClipboardCheck, NotebookPen } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { LogoWordmark } from "@/components/brand/logo";

const classSteps = [
  { icon: CalendarDays, title: "Schedule a class", detail: "Assign a tutor and set the next session." },
  { icon: ClipboardCheck, title: "Run the session", detail: "Mark attendance and share lesson materials." },
  { icon: NotebookPen, title: "Share progress", detail: "Publish results for students and their guardians." },
];

export default function HomePage() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-7xl flex-col px-6 sm:px-10">
      <header className="flex items-center border-b border-border py-5 sm:py-6">
        <LogoWordmark size={44} />
      </header>
      <main className="grid flex-1 items-center gap-10 py-12 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:py-20">
        <div>
          <h1 className="max-w-[13ch] text-5xl leading-[0.97] font-extrabold tracking-[-0.055em] text-balance sm:text-6xl xl:text-7xl">
            School operations for tutoring centres
          </h1>
          <p className="mt-6 max-w-md text-base leading-relaxed text-muted sm:text-lg">
            Bring class schedules, attendance, and student progress together in one place.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/login" size="lg">
              Sign in <ArrowRight aria-hidden="true" className="size-4" />
            </ButtonLink>
            {process.env.CLASSLANE_PUBLIC_DEMO === "true" && (
              <ButtonLink href="/demo" size="lg" variant="outline">Explore the demo</ButtonLink>
            )}
          </div>
        </div>
        <section aria-labelledby="class-workflow" className="brand-panel rounded-[1.75rem] p-6 sm:p-9">
          <h2 id="class-workflow" className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            From timetable to results
          </h2>
          <ol className="mt-7 space-y-3">
            {classSteps.map(({ icon: Icon, title, detail }) => (
              <li key={title} className="flex items-center gap-3.5 rounded-2xl border border-sidebar-border bg-sidebar-active-bg px-4 py-3.5 sm:gap-4 sm:px-5">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-ink text-brand-mint">
                  <Icon aria-hidden="true" className="size-[18px]" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold sm:text-base">{title}</h3>
                  <p className="mt-0.5 text-sm text-sidebar-fg">{detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </main>
    </div>
  );
}
