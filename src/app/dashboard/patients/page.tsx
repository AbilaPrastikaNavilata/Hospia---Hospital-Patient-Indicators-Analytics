import PatientsManagementClient from "@/components/PatientsManagementClient";
import { Suspense } from "react";

export default function PatientsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-slate-400">Memuat pencarian pasien...</div>}>
      <PatientsManagementClient />
    </Suspense>
  );
}
