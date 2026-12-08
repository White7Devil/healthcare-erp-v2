import React, { useState, useMemo } from 'react';
import { useFetchPatients } from '../hooks/useFetchPatients';
import { PatientForm } from '../components/PatientForm'; 
import { request, ApiError } from '../services/apiClient';
import { patientService } from '../services/patientService';
import type { Patient } from '../services/apiClient';
import type { PatientInput } from '../types/patient';
import { calculatePatientStats } from '../utils/patientStats';

type SortKey = 'id' | 'fullName' | 'dateOfBirth' | 'medicalRecordNumber';
type SortOrder = 'asc' | 'desc';

export const PatientRegistry: React.FC = () => {
  const [currentRole, setCurrentRole] = useState<'clerk' | 'admin'>('clerk');
  const { patients = [], isLoading, error, refetch } = useFetchPatients(currentRole);
  const [actionError, setActionError] = useState<string | null>(null);
  const dashboardStats = useMemo(() => calculatePatientStats(patients), [patients]);

  // Sorting and Search States
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortKey, setSortKey] = useState<SortKey>('id');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');

  // 🚀 Inline Editing States
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editFormData, setEditFormData] = useState<PatientInput>({
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    medicalRecordNumber: '',
  });
  const [inlineFieldErrors, setInlineFieldErrors] = useState<Record<string, string>>({});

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

  const handleEditChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    const finalValue = name === 'medicalRecordNumber' ? applyMRNMask(value) : value;
    
    setEditFormData((prev) => ({ ...prev, [name]: finalValue }));
    if (inlineFieldErrors[name]) {
      setInlineFieldErrors((prev) => {
        const copy = { ...prev };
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

    // Validation Check: Future Date
    const selectedDate = new Date(editFormData.dateOfBirth);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (selectedDate > today) {
      setInlineFieldErrors((prev) => ({ ...prev, dateOfBirth: 'Cannot be set in the future.' }));
      return;
    }

    // Validation Check: MRN Length
    if (editFormData.medicalRecordNumber.length < 10) {
      setInlineFieldErrors((prev) => ({ ...prev, medicalRecordNumber: 'Must be MRN-XXXX-X format.' }));
      return;
    }

    try {
      // 🚀 Dispatching PUT update transaction through our frontend service layer
      await patientService.update(id, editFormData, currentRole);
      setEditingId(null);
      refetch();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setActionError(err.message);
        if (err.fieldErrors) setInlineFieldErrors(err.fieldErrors);
      } else {
        setActionError(err instanceof Error ? err.message : 'Failed to execute update modification.');
      }
    }
  };

  const handleDelete = async (patientId: number) => {
    setActionError(null);
    try {
      await request(`/patients/${patientId}`, { method: 'DELETE' }, currentRole);
      refetch();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setActionError(`Security Block: Role '${currentRole.toUpperCase()}' lacks DELETE clearance. (HTTP ${err.status})`);
      } else if (err instanceof Error) {
        setActionError(err.message);
      } else {
        setActionError('Failed to execute deletion.');
      }
    }
  };

  const handleExportCSV = () => {
    if (filteredAndSortedPatients.length === 0) return;
    const headers = ['Record ID', 'Last Name', 'First Name', 'Date of Birth', 'Medical Record Number (MRN)'];
    const csvContent = [
      headers.join(','),
      ...filteredAndSortedPatients.map(p => [p.id, `"${p.lastName}"`, `"${p.firstName}"`, p.dateOfBirth, `"${p.medicalRecordNumber}"`].join(','))
    ].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Patient_Report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const requestSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortOrder('asc');
    }
  };

  const filteredAndSortedPatients = useMemo(() => {
    let result = [...patients];
    if (searchQuery.trim() !== '') {
      const lowerQuery = searchQuery.toLowerCase();
      result = result.filter(p => 
        p.firstName.toLowerCase().includes(lowerQuery) ||
        p.lastName.toLowerCase().includes(lowerQuery) ||
        p.medicalRecordNumber.toLowerCase().includes(lowerQuery)
      );
    }
    result.sort((a, b) => {
      let valA: string | number = '';
      let valB: string | number = '';
      if (sortKey === 'id') { valA = a.id; valB = b.id; }
      else if (sortKey === 'fullName') { valA = `${a.lastName}, ${a.firstName}`.toLowerCase(); valB = `${b.lastName}, ${b.firstName}`.toLowerCase(); }
      else if (sortKey === 'dateOfBirth') { valA = a.dateOfBirth; valB = b.dateOfBirth; }
      else if (sortKey === 'medicalRecordNumber') { valA = a.medicalRecordNumber; valB = b.medicalRecordNumber; }
      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
    return result;
  }, [patients, searchQuery, sortKey, sortOrder]);

  const getSortIndicator = (key: SortKey) => {
    if (sortKey !== key) return '↕️';
    return sortOrder === 'asc' ? '🔼' : '🔽';
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6 sm:p-10 font-sans">
      <div className="max-w-7xl mx-auto">
        
        {/* Security Context Switcher Matrix */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <span className="text-xl">🛡️</span>
            <div>
              <p className="text-sm font-bold text-blue-900">Spring Security Context Switcher Matrix</p>
              <p className="text-xs text-blue-700 font-medium">Simulate credentials to test backend permission profiles.</p>
            </div>
          </div>
          <div className="flex bg-white border border-gray-300 rounded-md p-1 shadow-sm font-semibold">
            <button onClick={() => { setCurrentRole('clerk'); setActionError(null); }} className={`px-4 py-1.5 text-xs rounded transition-all ${currentRole === 'clerk' ? 'bg-blue-600 text-white shadow-sm' : 'text-gray-600'}`}>Clerk Mode</button>
            <button onClick={() => { setCurrentRole('admin'); setActionError(null); }} className={`px-4 py-1.5 text-xs rounded transition-all ${currentRole === 'admin' ? 'bg-red-600 text-white shadow-sm' : 'text-gray-600'}`}>Admin Mode</button>
          </div>
        </div>

        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Total Registered Patients', value: dashboardStats.totalRecords, color: 'text-gray-900' },
            { label: 'Average Patient Age', value: <>{dashboardStats.averageAge} <span className="text-sm font-normal text-gray-500">yrs</span></>, color: 'text-blue-600' },
            { label: 'Adult Profiles (18+)', value: dashboardStats.adultsCount, color: 'text-emerald-600' },
            { label: 'Pediatric Profiles (<18)', value: dashboardStats.minorsCount, color: 'text-amber-600' },
          ].map(({ label, value, color }) => (
            <div key={label} className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">{label}</p>
              <p className={`mt-1 text-2xl font-bold ${color}`}>
                {isLoading ? '…' : error ? '—' : value}
              </p>
            </div>
          ))}
        </div>
        <p className="mb-6 -mt-6 text-xs text-gray-500">
          Age statistics include only patients with valid dates of birth.
        </p>

        <PatientForm onPatientAdded={refetch} currentRole={currentRole} />

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-6 border-b border-gray-200 gap-4 mt-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Active EMR Grid Records</h1>
            <p className="text-sm text-gray-500 mt-1">Context: <span className="font-bold underline uppercase">{currentRole}</span></p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
            <input type="text" placeholder="🔍 Search name or MRN..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="px-4 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white w-full sm:w-64" />
            <button onClick={handleExportCSV} disabled={filteredAndSortedPatients.length === 0} className="inline-flex items-center justify-center px-4 py-2 border border-gray-300 rounded-md text-sm font-semibold text-gray-700 bg-white hover:bg-gray-50 transition disabled:opacity-40">Export CSV</button>
            <button onClick={refetch} className="inline-flex items-center justify-center px-4 py-2 border rounded-md text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition">Refresh</button>
          </div>
        </div>

        {actionError && (
          <div className="mt-4 bg-orange-50 border-l-4 border-orange-500 p-4 rounded-md shadow-sm">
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
                    <th scope="col" className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">
                      <button type="button" onClick={() => requestSort('id')}>ID {getSortIndicator('id')}</button>
                    </th>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">
                      <button type="button" onClick={() => requestSort('fullName')}>Name {getSortIndicator('fullName')}</button>
                    </th>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">
                      <button type="button" onClick={() => requestSort('dateOfBirth')}>Date of birth {getSortIndicator('dateOfBirth')}</button>
                    </th>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600">
                      <button type="button" onClick={() => requestSort('medicalRecordNumber')}>MRN {getSortIndicator('medicalRecordNumber')}</button>
                    </th>
                    <th scope="col" className="px-4 py-3 text-right text-xs font-semibold uppercase text-gray-600">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredAndSortedPatients.map((patient) => {
                    const isEditing = editingId === patient.id;

                    return (
                      <tr key={patient.id} className="align-top">
                        <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">{patient.id}</td>
                        <td className="px-4 py-3">
                          {isEditing ? (
                            <div className="grid gap-2">
                              <label className="sr-only" htmlFor={`firstName-${patient.id}`}>First name</label>
                              <input id={`firstName-${patient.id}`} name="firstName" value={editFormData.firstName} onChange={handleEditChange} required className="rounded border border-gray-300 px-2 py-1 text-sm" />
                              <label className="sr-only" htmlFor={`lastName-${patient.id}`}>Last name</label>
                              <input id={`lastName-${patient.id}`} name="lastName" value={editFormData.lastName} onChange={handleEditChange} required className="rounded border border-gray-300 px-2 py-1 text-sm" />
                              {(inlineFieldErrors.firstName || inlineFieldErrors.lastName) && (
                                <p className="text-xs text-red-600">{inlineFieldErrors.firstName ?? inlineFieldErrors.lastName}</p>
                              )}
                            </div>
                          ) : (
                            <span className="text-sm font-medium text-gray-900">{patient.lastName}, {patient.firstName}</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {isEditing ? (
                            <>
                              <label className="sr-only" htmlFor={`dateOfBirth-${patient.id}`}>Date of birth</label>
                              <input id={`dateOfBirth-${patient.id}`} name="dateOfBirth" type="date" max={new Date().toISOString().slice(0, 10)} value={editFormData.dateOfBirth} onChange={handleEditChange} required className="rounded border border-gray-300 px-2 py-1 text-sm" />
                              {inlineFieldErrors.dateOfBirth && <p className="mt-1 text-xs text-red-600">{inlineFieldErrors.dateOfBirth}</p>}
                            </>
                          ) : (
                            <span className="text-sm text-gray-600">{patient.dateOfBirth}</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {isEditing ? (
                            <>
                              <label className="sr-only" htmlFor={`medicalRecordNumber-${patient.id}`}>Medical record number</label>
                              <input id={`medicalRecordNumber-${patient.id}`} name="medicalRecordNumber" value={editFormData.medicalRecordNumber} onChange={handleEditChange} required className="rounded border border-gray-300 px-2 py-1 text-sm" />
                              {inlineFieldErrors.medicalRecordNumber && <p className="mt-1 text-xs text-red-600">{inlineFieldErrors.medicalRecordNumber}</p>}
                            </>
                          ) : (
                            <span className="font-mono text-sm text-gray-700">{patient.medicalRecordNumber}</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          {isEditing ? (
                            <div className="flex justify-end gap-2">
                              <button type="button" onClick={() => handleUpdate(patient.id)} className="rounded bg-blue-600 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-700">Save</button>
                              <button type="button" onClick={cancelEditing} className="rounded border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50">Cancel</button>
                            </div>
                          ) : (
                            <div className="flex justify-end gap-2">
                              <button type="button" onClick={() => startEditing(patient)} className="rounded border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100">Edit</button>
                              <button type="button" onClick={() => handleDelete(patient.id)} className="rounded border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-100">Delete</button>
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
      </div>
    </div>
  );
};

export default PatientRegistry;
