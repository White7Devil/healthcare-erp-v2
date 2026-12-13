import React, { useState, useEffect, useCallback } from 'react';
import { appointmentService } from '../services/appointmentService';
import { ApiError, type Appointment, type AppointmentStatus, type Patient, type UserRole } from '../services/apiClient';

interface AppointmentsPanelProps {
  patients: Patient[];
  currentRole: UserRole;
}

export const AppointmentsPanel: React.FC<AppointmentsPanelProps> = ({ patients, currentRole }) => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Booking form state
  const [patientId, setPatientId] = useState<string>('');
  const [doctorName, setDoctorName] = useState('');
  const [department, setDepartment] = useState('General Medicine');
  const [appointmentDateTime, setAppointmentDateTime] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadAppointments = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await appointmentService.getAll(currentRole);
      setAppointments(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load appointments.');
    } finally {
      setIsLoading(false);
    }
  }, [currentRole]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  // Minimum datetime string for HTML datetime-local input (YYYY-MM-DDTHH:mm)
  const getMinDateTime = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  };

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionMsg(null);
    if (!patientId) {
      setActionMsg({ type: 'error', text: 'Please select a patient from the dropdown.' });
      return;
    }

    setIsSubmitting(true);
    try {
      await appointmentService.schedule(
        {
          patientId: Number(patientId),
          doctorName,
          department,
          appointmentDateTime,
          notes: notes.trim() || undefined,
        },
        currentRole
      );
      setActionMsg({ type: 'success', text: 'Appointment scheduled successfully.' });
      setPatientId('');
      setDoctorName('');
      setAppointmentDateTime('');
      setNotes('');
      await loadAppointments();
    } catch (err) {
      setActionMsg({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Failed to schedule appointment.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusChange = async (id: number, status: AppointmentStatus) => {
    setActionMsg(null);
    try {
      await appointmentService.updateStatus(id, status, currentRole);
      loadAppointments();
    } catch (err) {
      setActionMsg({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Failed to update status.',
      });
    }
  };

  const handleDelete = async (id: number) => {
    setActionMsg(null);
    try {
      await appointmentService.delete(id, currentRole);
      loadAppointments();
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setActionMsg({
          type: 'error',
          text: `Security Block: Role '${currentRole.toUpperCase()}' lacks DELETE clearance. (HTTP 403)`,
        });
      } else {
        setActionMsg({ type: 'error', text: 'Failed to delete appointment.' });
      }
    }
  };

  const filteredAppointments = appointments.filter(
    (a) => statusFilter === 'ALL' || a.status === statusFilter
  );

  const getStatusBadge = (status: AppointmentStatus) => {
    switch (status) {
      case 'SCHEDULED':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'COMPLETED':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'CANCELLED':
        return 'bg-gray-100 text-gray-600 border-gray-300';
    }
  };

  return (
    <div className="space-y-8">
      {/* Schedule Appointment Form */}
      <div className="bg-white shadow rounded-lg p-6 border border-gray-200 max-w-4xl mx-auto">
        <h2 className="text-lg font-bold text-gray-900 mb-4">Schedule Clinical Appointment</h2>

        {actionMsg && (
          <div
            className={`mb-4 border-l-4 p-3 rounded text-sm font-medium ${
              actionMsg.type === 'error'
                ? 'bg-red-50 border-red-400 text-red-700'
                : 'bg-green-50 border-green-400 text-green-700'
            }`}
          >
            {actionMsg.type === 'error' ? '⚠️ ' : '✅ '}
            {actionMsg.text}
          </div>
        )}

        <form onSubmit={handleSchedule} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Select Patient</label>
            <select
              required
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">-- Choose Registered Patient --</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.lastName}, {p.firstName} ({p.medicalRecordNumber})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Department</label>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="General Medicine">General Medicine</option>
              <option value="Cardiology">Cardiology</option>
              <option value="Pediatrics">Pediatrics</option>
              <option value="Orthopedics">Orthopedics</option>
              <option value="Diagnostics">Diagnostics</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Attending Doctor</label>
            <input
              type="text"
              required
              placeholder="e.g., Dr. Sharma"
              value={doctorName}
              onChange={(e) => setDoctorName(e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Date &amp; Time</label>
            <input
              type="datetime-local"
              required
              min={getMinDateTime()}
              value={appointmentDateTime}
              onChange={(e) => setAppointmentDateTime(e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Clinical Notes (Optional)</label>
            <input
              type="text"
              placeholder="Reason for visit or prep instructions..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="sm:col-span-2 flex justify-end mt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition disabled:opacity-50"
            >
              {isSubmitting ? 'Booking...' : 'Book Appointment'}
            </button>
          </div>
        </form>
      </div>

      {/* Appointments Schedule Grid */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-gray-200 gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Clinical Appointment Schedule</h2>
            <p className="text-xs text-gray-500 mt-0.5">Filter by status or update visit progress inline</p>
          </div>
          <div className="flex items-center gap-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-gray-300 rounded-md px-3 py-1.5 text-sm bg-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="SCHEDULED">Scheduled</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
            <button
              onClick={loadAppointments}
              className="px-4 py-1.5 rounded-md text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700"
            >
              Refresh
            </button>
          </div>
        </div>

        <div className="mt-4">
          {isLoading && <p role="status" className="text-sm text-gray-600">Loading appointments…</p>}
          {error && <p className="text-sm text-red-600 font-medium">⚠️ {error}</p>}

          {!isLoading && !error && filteredAppointments.length === 0 && (
            <div className="text-center py-12 bg-white rounded-lg border border-dashed border-gray-300">
              <p className="text-gray-500 text-base">No appointments matched the selected status.</p>
            </div>
          )}

          {!isLoading && !error && filteredAppointments.length > 0 && (
            <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-100">
                  <tr>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Patient</th>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Doctor / Department</th>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Date &amp; Time</th>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">Status</th>
                    <th scope="col" className="px-4 py-3 text-right text-xs font-semibold uppercase text-gray-600">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredAppointments.map((appointment) => (
                    <tr key={appointment.id} className="align-top">
                      <td className="px-4 py-3">
                        <p className="text-sm font-medium text-gray-900">{appointment.patientName}</p>
                        <p className="text-xs text-gray-500">{appointment.patientMrn}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-sm text-gray-900">{appointment.doctorName}</p>
                        <p className="text-xs text-gray-500">{appointment.department}</p>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">
                        {new Date(appointment.appointmentDateTime).toLocaleString()}
                        {appointment.notes && (
                          <p className="mt-1 max-w-xs text-xs text-gray-500">{appointment.notes}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex rounded-full border px-2 py-1 text-xs font-semibold ${getStatusBadge(appointment.status)}`}>
                          {appointment.status}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <div className="flex justify-end gap-2">
                          <select
                            aria-label={`Update status for ${appointment.patientName}`}
                            value={appointment.status}
                            onChange={(e) => handleStatusChange(appointment.id, e.target.value as AppointmentStatus)}
                            className="rounded border border-gray-300 px-2 py-1 text-xs bg-white"
                          >
                            <option value="SCHEDULED">Scheduled</option>
                            <option value="COMPLETED">Completed</option>
                            <option value="CANCELLED">Cancelled</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => handleDelete(appointment.id)}
                            className="rounded border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
