import { Upload } from "lucide-react";
import { requireUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ButtonLink } from "@/components/ui/button";

export default async function TutorUploadsPage() {
  const user = await requireUser(["TUTOR"]);
  const tutor = await prisma.tutor.findUnique({ where: { userId: user.id }, include: { classes: true } });

  return (
    <div>
      <PageHeader title="Upload Material" description="Choose a class to upload files or recordings to." />
      {!tutor || tutor.classes.length === 0 ? (
        <EmptyState icon={Upload} title="No classes assigned yet" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tutor.classes.map((c) => (
            <Card key={c.id}>
              <CardContent>
                <p className="font-medium text-sm mb-3">{c.name}</p>
                <div className="flex gap-2">
                  <ButtonLink href={`/tutor/classes/${c.id}?tab=files`} size="sm" variant="outline">Upload file</ButtonLink>
                  <ButtonLink href={`/tutor/classes/${c.id}?tab=recordings`} size="sm" variant="outline">Upload recording</ButtonLink>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
