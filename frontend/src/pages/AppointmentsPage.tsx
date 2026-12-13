import { useState } from "react";
import { useFetchPatients } from "../hooks/useFetchPatients";
import { AppointmentsPanel } from "../components/AppointmentsPanel";
import type { UserRole } from "../services/apiClient";

export default function AppointmentsPage() {
  const [currentRole, setCurrentRole] = useState<UserRole>("clerk");
  const { patients = [] } = useFetchPatients(currentRole);

  return (
    <div className="space-y-6">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-blue-900">Spring Security Context Switcher</p>
          <p className="text-xs text-blue-700">Switch between Clerk and Admin roles to test appointment permissions.</p>
        </div>
        <div className="flex bg-white border border-gray-300 rounded-md p-1 shadow-sm font-semibold">
          <button
            onClick={() => setCurrentRole("clerk")}
            className={`px-4 py-1.5 text-xs rounded transition-all ${
              currentRole === "clerk" ? "bg-blue-600 text-white" : "text-gray-600"
            }`}
          >
            Clerk Mode
          </button>
          <button
            onClick={() => setCurrentRole("admin")}
            className={`px-4 py-1.5 text-xs rounded transition-all ${
              currentRole === "admin" ? "bg-red-600 text-white" : "text-gray-600"
            }`}
          >
            Admin Mode
          </button>
        </div>
      </div>

      <AppointmentsPanel patients={patients} currentRole={currentRole} />
    </div>
  );
}
