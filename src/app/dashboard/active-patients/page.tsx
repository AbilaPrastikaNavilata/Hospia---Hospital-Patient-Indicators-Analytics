import { redirect } from "next/navigation";

export default function ActivePatientsPage() {
  redirect("/dashboard/patients");
}
