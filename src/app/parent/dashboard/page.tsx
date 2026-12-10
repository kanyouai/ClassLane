import { redirect } from "next/navigation";
import { requireUser } from "@/lib/current-user";

export default async function GuardianDashboardPage() {
  await requireUser(["PARENT"]);
  redirect("/parent/progress");
}
