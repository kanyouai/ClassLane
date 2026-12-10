import { redirect } from "next/navigation";
import { requireUser } from "@/lib/current-user";

export default async function GuardianChildrenPage() {
  await requireUser(["PARENT"]);
  redirect("/parent/progress");
}
