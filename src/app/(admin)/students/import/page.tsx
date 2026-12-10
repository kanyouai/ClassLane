import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { ButtonLink } from "@/components/ui/button";
import { StudentCsvImport } from "@/components/students/student-csv-import";
import { requireUser } from "@/lib/current-user";

export default async function StudentImportPage() {
  await requireUser(["ADMIN"]);
  return (
    <div className="max-w-4xl">
      <PageHeader title="Import students" description="Preview your file and check duplicates before adding accounts."
        actions={<ButtonLink href="/students" variant="outline">Back to students</ButtonLink>} />
      <Card><CardContent>
        <StudentCsvImport />
      </CardContent></Card>
    </div>
  );
}
