import React, { useMemo, useState } from 'react';
import { AppointmentsPanel } from '../components/AppointmentsPanel';
import { PatientForm } from '../components/PatientForm';
import { useFetchPatients } from '../hooks/useFetchPatients';
import { ApiError, request, type AuditLogEntry, type Patient } from '../services/apiClient';
import { patientService } from '../services/patientService';
import type { PatientInput } from '../types/patient';

type SortKey = 'id' | 'fullName' | 'dateOfBirth' | 'medicalRecordNumber';
type SortOrder = 'asc' | 'desc';

export const PatientRegistry: React.FC = () => {
  const [currentRole, setCurrentRole] = useState<'clerk' | 'admin'>('clerk');
  const [activeTab, setActiveTab] = useState<'patients' | 'appointments'>('patients');
  const { patients = [], isLoading, error, refetch } = useFetchPatients(currentRole);
  const [actionError, setActionError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('id');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editFormData, setEditFormData] = useState<PatientInput>({
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    medicalRecordNumber: '',
  });
  const [inlineFieldErrors, setInlineFieldErrors] = useState<Record<string, string>>({});
  const [showAuditModal, setShowAuditModal] = useState(false);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  const applyMRNMask = (rawValue: string): string => {
    let clean = rawValue.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!clean) return '';
    if (!clean.startsWith('MRN')) clean = 'MRN' + clean;
    const prefix = clean.substring(0, 3);
    const body = clean.substring(3, 7);
    const checkDigit = clean.substring(7, 8);
    if (checkDigit) return `${prefix}-${body}-${checkDigit}`;
    if (body) return `${prefix}-${body}`;
    return prefix;
  };

  const handleEditChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    const finalValue = name === 'medicalRecordNumber' ? applyMRNMask(value) : value;
    setEditFormData((previous) => ({ ...previous, [name]: finalValue }));
    if (inlineFieldErrors[name]) {
      setInlineFieldErrors((previous) => {
        const copy = { ...previous };
        delete copy[name];
        return copy;
      });
    }
  };

  const startEditing = (patient: Patient) => {
    setEditingId(patient.id);
    setInlineFieldErrors({});
    setActionError(null);
    setEditFormData({
      firstName: patient.firstName,
      lastName: patient.lastName,
      dateOfBirth: patient.dateOfBirth,
      medicalRecordNumber: patient.medicalRecordNumber,
    });
  };

  const cancelEditing = () => {
    setEditingId(null);
    setInlineFieldErrors({});
  };

  const handleUpdate = async (id: number) => {
    setInlineFieldErrors({});
    setActionError(null);
    const selectedDate = new Date(editFormData.dateOfBirth);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (selectedDate > today) {
      setInlineFieldErrors({ dateOfBirth: 'Cannot be set in the future.' });
      return;
    }
    if (editFormData.medicalRecordNumber.length < 10) {
      setInlineFieldErrors({ medicalRecordNumber: 'Must be MRN-XXXX-X format.' });
      return;
    }
    try {
      await patientService.update(id, editFormData, currentRole);
      setEditingId(null);
      refetch();
    } catch (err) {
      if (err instanceof ApiError) {
        setActionError(err.message);
        if (err.fieldErrors) setInlineFieldErrors(err.fieldErrors);
      } else {
        setActionError('Failed to execute update modification.');
      }
    }
  };

  const handleDelete = async (patientId: number) => {
    setActionError(null);
    try {
      await request(`/patients/${patientId}`, { method: 'DELETE' }, currentRole);
      refetch();
    } catch (err) {
      setActionError(err instanceof ApiError
        ? `Security Block: Role '${currentRole.toUpperCase()}' lacks DELETE clearance. (HTTP ${err.status})`
        : 'Failed to execute deletion.');
    }
  };

  const handleOpenAuditLogs = async () => {
    setActionError(null);
    setLoadingLogs(true);
    try {
      const logs = await request<AuditLogEntry[]>('/patients/audit-logs', { method: 'GET' }, currentRole);
      setAuditLogs(logs);
      setShowAuditModal(true);
    } catch (err) {
      setActionError(err instanceof ApiError
        ? `Security Block: Role '${currentRole.toUpperCase()}' cannot access Audit Logs. (HTTP ${err.status})`
        : 'Failed to load audit logs.');
    } finally {
      setLoadingLogs(false);
    }
  };

  const handleExportCSV = () => {
    if (filteredAndSortedPatients.length === 0) return;
    const csvContent = [
      ['Record ID', 'Last Name', 'First Name', 'Date of Birth', 'Medical Record Number (MRN)'].join(','),
      ...filteredAndSortedPatients.map((patient) =>
        [patient.id, `"${patient.lastName}"`, `"${patient.firstName}"`, patient.dateOfBirth, `"${patient.medicalRecordNumber}"`].join(',')),
    ].join('\n');
    const url = URL.createObjectURL(new Blob([csvContent], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Patient_Report.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const requestSort = (key: SortKey) => {
    if (sortKey === key) setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    else {
      setSortKey(key);
      setSortOrder('asc');
    }
  };

  const filteredAndSortedPatients = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const result = patients.filter((patient) =>
      !query
      || patient.firstName.toLowerCase().includes(query)
      || patient.lastName.toLowerCase().includes(query)
      || patient.medicalRecordNumber.toLowerCase().includes(query));
    result.sort((a, b) => {
      let valueA: string | number = '';
      let valueB: string | number = '';
      if (sortKey === 'id') {
        valueA = a.id;
        valueB = b.id;
      } else if (sortKey === 'fullName') {
        valueA = `${a.lastName}, ${a.firstName}`.toLowerCase();
        valueB = `${b.lastName}, ${b.firstName}`.toLowerCase();
      } else if (sortKey === 'dateOfBirth') {
        valueA = a.dateOfBirth;
        valueB = b.dateOfBirth;
      } else {
        valueA = a.medicalRecordNumber;
        valueB = b.medicalRecordNumber;
      }
      if (valueA < valueB) return sortOrder === 'asc' ? -1 : 1;
      if (valueA > valueB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
    return result;
  }, [patients, searchQuery, sortKey, sortOrder]);

  const dashboardStats = useMemo(() => {
    const today = new Date();
    let totalAge = 0;
    let validAgeCount = 0;
    let minorsCount = 0;
    patients.forEach((patient) => {
      if (!patient.dateOfBirth) return;
      const dob = new Date(patient.dateOfBirth);
      let age = today.getFullYear() - dob.getFullYear();
      if (today.getMonth() < dob.getMonth()
        || (today.getMonth() === dob.getMonth() && today.getDate() < dob.getDate())) age--;
      if (age >= 0) {
        totalAge += age;
        validAgeCount++;
        if (age < 18) minorsCount++;
      }
    });
    return {
      totalRecords: patients.length,
      averageAge: validAgeCount > 0 ? Math.round(totalAge / validAgeCount) : 0,
      minorsCount,
      adultsCount: patients.length - minorsCount,
    };
  }, [patients]);

  const getSortIndicator = (key: SortKey) =>
    sortKey !== key ? '↕️' : sortOrder === 'asc' ? '🔼' : '🔽';

  return (
    <div className="min-h-screen bg-gray-50 p-6 sm:p-10 font-sans">
      <div className="max-w-7xl mx-auto">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <span className="text-xl">🛡️</span>
            <div>
              <p className="text-sm font-bold text-blue-900">Spring Security Context Switcher Matrix</p>
              <p className="text-xs text-blue-700 font-medium">Simulate credentials to test backend permission profiles.</p>
            </div>
          </div>
          <div className="flex bg-white border border-gray-300 rounded-md p-1 shadow-sm font-semibold">
            <button onClick={() => { setCurrentRole('clerk'); setActionError(null); }}
              className={`px-4 py-1.5 text-xs rounded ${currentRole === 'clerk' ? 'bg-blue-600 text-white' : 'text-gray-600'}`}>Clerk Mode</button>
            <button onClick={() => { setCurrentRole('admin'); setActionError(null); }}
              className={`px-4 py-1.5 text-xs rounded ${currentRole === 'admin' ? 'bg-red-600 text-white' : 'text-gray-600'}`}>Admin Mode</button>
          </div>
        </div>

        <div className="flex space-x-2 border-b border-gray-200 mb-6">
          <button onClick={() => setActiveTab('patients')}
            className={`px-4 py-2 text-sm font-semibold border-b-2 ${activeTab === 'patients' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500'}`}>
            Patient Registry
          </button>
          <button onClick={() => setActiveTab('appointments')}
            className={`px-4 py-2 text-sm font-semibold border-b-2 ${activeTab === 'appointments' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500'}`}>
            Appointments
          </button>
        </div>

        {activeTab === 'appointments' ? (
          <AppointmentsPanel patients={patients} currentRole={currentRole} />
        ) : (
          <>
            <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: 'Total Registered Patients', value: dashboardStats.totalRecords, color: 'text-gray-900' },
                { label: 'Average Patient Age', value: `${dashboardStats.averageAge} yrs`, color: 'text-blue-600' },
                { label: 'Adult Profiles (18+)', value: dashboardStats.adultsCount, color: 'text-emerald-600' },
                { label: 'Pediatric Profiles (<18)', value: dashboardStats.minorsCount, color: 'text-amber-600' },
              ].map((stat) => (
                <div key={stat.label} className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
                  <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">{stat.label}</p>
                  <p className={`mt-1 text-2xl font-bold ${stat.color}`}>
                    {isLoading ? '…' : error ? '—' : stat.value}
                  </p>
                </div>
              ))}
            </div>

            <PatientForm onPatientAdded={refetch} currentRole={currentRole} />

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-6 border-b border-gray-200 gap-4">
              <div>
                <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Active EMR Grid Records</h1>
                <p className="text-sm text-gray-500 mt-1">Context: <span className="font-bold underline uppercase">{currentRole}</span></p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <input type="text" placeholder="🔍 Search name or MRN..." value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm bg-white w-full sm:w-64" />
                {currentRole === 'admin' && (
                  <button onClick={handleOpenAuditLogs} disabled={loadingLogs}
                    className="px-4 py-2 border border-purple-300 rounded-md text-sm font-semibold text-purple-700 bg-purple-50">
                    {loadingLogs ? 'Loading...' : 'Audit Logs'}
                  </button>
                )}
                <button onClick={handleExportCSV} disabled={filteredAndSortedPatients.length === 0}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-semibold text-gray-700 bg-white disabled:opacity-40">
                  Export CSV
                </button>
                <button onClick={refetch} className="px-4 py-2 rounded-md text-sm font-semibold text-white bg-blue-600">Refresh</button>
              </div>
            </div>

            {actionError && (
              <div className="mt-4 bg-orange-50 border-l-4 border-orange-500 p-4 rounded-md">
                <p className="text-sm text-orange-800 font-bold">{actionError}</p>
              </div>
            )}

            <div className="mt-6">
              {isLoading && <p role="status" className="text-sm text-gray-600">Loading patient records…</p>}
              {error && <p className="text-sm text-red-600 font-medium">⚠️ {error}</p>}
              {!isLoading && !error && filteredAndSortedPatients.length === 0 && (
                <div className="text-center py-12 bg-white rounded-lg border border-dashed border-gray-300">
                  <p className="text-gray-500 text-base">No patient profiles matched your configuration.</p>
                </div>
              )}
              {!isLoading && !error && filteredAndSortedPatients.length > 0 && (
                <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-100">
                      <tr>
                        <th className="px-4 py-3 text-left"><button onClick={() => requestSort('id')}>ID {getSortIndicator('id')}</button></th>
                        <th className="px-4 py-3 text-left"><button onClick={() => requestSort('fullName')}>Name {getSortIndicator('fullName')}</button></th>
                        <th className="px-4 py-3 text-left"><button onClick={() => requestSort('dateOfBirth')}>Date of birth {getSortIndicator('dateOfBirth')}</button></th>
                        <th className="px-4 py-3 text-left"><button onClick={() => requestSort('medicalRecordNumber')}>MRN {getSortIndicator('medicalRecordNumber')}</button></th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {filteredAndSortedPatients.map((patient) => {
                        const isEditing = editingId === patient.id;
                        return (
                          <tr key={patient.id} className="align-top">
                            <td className="px-4 py-3 text-sm text-gray-600">{patient.id}</td>
                            <td className="px-4 py-3">
                              {isEditing ? (
                                <div className="grid gap-2">
                                  <input name="firstName" value={editFormData.firstName} onChange={handleEditChange} className="rounded border px-2 py-1 text-sm" />
                                  <input name="lastName" value={editFormData.lastName} onChange={handleEditChange} className="rounded border px-2 py-1 text-sm" />
                                </div>
                              ) : <span className="text-sm font-medium">{patient.lastName}, {patient.firstName}</span>}
                            </td>
                            <td className="px-4 py-3">
                              {isEditing ? (
                                <>
                                  <input name="dateOfBirth" type="date" max={new Date().toISOString().slice(0, 10)}
                                    value={editFormData.dateOfBirth} onChange={handleEditChange} className="rounded border px-2 py-1 text-sm" />
                                  {inlineFieldErrors.dateOfBirth && <p className="mt-1 text-xs text-red-600">{inlineFieldErrors.dateOfBirth}</p>}
                                </>
                              ) : <span className="text-sm text-gray-600">{patient.dateOfBirth}</span>}
                            </td>
                            <td className="px-4 py-3">
                              {isEditing ? (
                                <>
                                  <input name="medicalRecordNumber" value={editFormData.medicalRecordNumber}
                                    onChange={handleEditChange} className="rounded border px-2 py-1 text-sm" />
                                  {inlineFieldErrors.medicalRecordNumber && <p className="mt-1 text-xs text-red-600">{inlineFieldErrors.medicalRecordNumber}</p>}
                                </>
                              ) : <span className="font-mono text-sm text-gray-700">{patient.medicalRecordNumber}</span>}
                            </td>
                            <td className="px-4 py-3 text-right">
                              {isEditing ? (
                                <div className="flex justify-end gap-2">
                                  <button onClick={() => handleUpdate(patient.id)} className="rounded bg-blue-600 px-3 py-1 text-xs font-semibold text-white">Save</button>
                                  <button onClick={cancelEditing} className="rounded border px-3 py-1 text-xs font-semibold">Cancel</button>
                                </div>
                              ) : (
                                <div className="flex justify-end gap-2">
                                  <button onClick={() => startEditing(patient)} className="rounded border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">Edit</button>
                                  <button onClick={() => handleDelete(patient.id)} className="rounded border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">Delete</button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {showAuditModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
            <div className="max-h-[80vh] w-full max-w-3xl overflow-auto rounded-lg bg-white p-6 shadow-xl">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-bold">Patient Audit Logs</h2>
                <button onClick={() => setShowAuditModal(false)} className="rounded border px-3 py-1 text-sm">Close</button>
              </div>
              {auditLogs.length === 0 ? (
                <p className="text-sm text-gray-500">No audit records found.</p>
              ) : (
                <div className="space-y-2">
                  {auditLogs.map((log) => (
                    <div key={log.id} className="rounded border border-gray-200 p-3 text-sm">
                      <p className="font-semibold">{log.action} — {log.performedBy}</p>
                      <p className="text-gray-600">{log.details}</p>
                      <p className="text-xs text-gray-400">{new Date(log.timestamp).toLocaleString()}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PatientRegistry;
