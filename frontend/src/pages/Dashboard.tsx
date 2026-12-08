import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useFetchPatients } from "../hooks/useFetchPatients";
import { calculatePatientStats } from "../utils/patientStats";

export default function Dashboard() {
  const { patients, isLoading, error } = useFetchPatients("clerk");
  const dashboardStats = useMemo(() => calculatePatientStats(patients), [patients]);

  return (
    <section>
      <h1 className="mb-6 text-2xl font-semibold">Dashboard</h1>
      {error ? (
        <p role="alert" className="rounded-md border border-alert/30 bg-alert-soft p-4 text-sm text-alert">
          Patient statistics are unavailable: {error}
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Registered patients", value: dashboardStats.totalRecords },
            { label: "Average age", value: `${dashboardStats.averageAge} years` },
            { label: "Minors", value: dashboardStats.minorsCount },
            { label: "Adults", value: dashboardStats.adultsCount },
          ].map(({ label, value }) => (
            <div key={label} className="rounded-md border border-line bg-surface p-6">
              <p className="text-sm text-muted">{label}</p>
              <p className="mt-2 text-3xl font-semibold tabular-nums">
                {isLoading ? "…" : value}
              </p>
            </div>
          ))}
        </div>
      )}
      <p className="mt-3 text-xs text-muted">
        Age statistics include only patients with valid dates of birth.
      </p>
      <Link to="/patients" className="mt-4 inline-block text-sm font-medium text-clinic underline">
          Open patient registry
      </Link>
    </section>
  );
}
