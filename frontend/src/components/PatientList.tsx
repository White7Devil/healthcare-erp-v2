import type { Patient } from "../types/patient";

const dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeZone: "UTC" });

function formatDate(isoDate: string): string {
  return dateFormatter.format(new Date(`${isoDate}T00:00:00Z`));
}

interface PatientListProps {
  patients: Patient[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

export default function PatientList({ patients, loading, error, onRetry }: PatientListProps) {
  if (loading) {
    return (
      <p role="status" className="rounded-md border border-line bg-surface p-6 text-sm text-muted">
        Loading patients…
      </p>
    );
  }

  if (error) {
    return (
      <div role="alert" className="rounded-md border border-alert/30 bg-alert-soft p-6">
        <p className="text-sm font-medium text-alert">Patients could not be loaded</p>
        <p className="mt-1 text-sm text-ink">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 rounded-md bg-clinic px-3 py-2 text-sm font-medium text-white hover:bg-clinic-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clinic"
        >
          Try again
        </button>
      </div>
    );
  }

  if (patients.length === 0) {
    return (
      <p className="rounded-md border border-line bg-surface p-6 text-sm text-muted">
        No patients are registered yet. Use the form above to register the first one.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-md border border-line bg-surface">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-line bg-paper text-muted">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">MRN</th>
            <th scope="col" className="px-4 py-3 font-medium">Last name</th>
            <th scope="col" className="px-4 py-3 font-medium">First name</th>
            <th scope="col" className="px-4 py-3 font-medium">Date of birth</th>
          </tr>
        </thead>
        <tbody>
          {patients.map((p) => (
            <tr key={p.id} className="border-b border-line last:border-b-0">
              <td className="px-4 py-3 tabular-nums">{p.medicalRecordNumber}</td>
              <td className="px-4 py-3">{p.lastName}</td>
              <td className="px-4 py-3">{p.firstName}</td>
              <td className="px-4 py-3 tabular-nums">{formatDate(p.dateOfBirth)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
