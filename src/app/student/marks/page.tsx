import { requireUser } from "@/lib/current-user";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { LearningHistory } from "@/components/campus/learning-history";

export default async function StudentMarksPage() {
  const user = await requireUser(["STUDENT"]);
  if (!user.studentProfile || user.studentProfile.status !== "ACTIVE") return <EmptyState title="Student access is unavailable" />;
  return (
    <div>
      <PageHeader title="Published results" />
      <LearningHistory actorId={user.id} studentId={user.studentProfile.id} resultsOnly />
    </div>
  );
}
