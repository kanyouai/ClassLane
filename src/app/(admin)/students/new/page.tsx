import { PageHeader } from "@/components/ui/page-header";
import { CreateStudentForm } from "@/components/students/create-student-form";

export default function NewStudentPage() {
  return (
    <div>
      <PageHeader title="Add Student" description="Creates a student profile, a unique student ID, and a login." />
      <CreateStudentForm />
    </div>
  );
}
