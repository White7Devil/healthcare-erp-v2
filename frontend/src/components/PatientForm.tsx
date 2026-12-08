import React, { useState } from 'react';
import { ApiError, type UserRole } from "../services/apiClient";
import { patientService } from "../services/patientService";
import type { PatientInput } from "../types/patient";

interface PatientFormProps {
  onPatientAdded: () => void;
  currentRole: UserRole;
}

export const PatientForm: React.FC<PatientFormProps> = ({ onPatientAdded, currentRole }) => {
  const [formData, setFormData] = useState<PatientInput>({
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    medicalRecordNumber: '',
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const getTodayString = (): string => {
    return new Date().toISOString().split('T')[0];
  };

  // 🚀 Feature 4: Automated Text Formatting Mask Logic for MRN
  const applyMRNMask = (rawValue: string): string => {
    // 1. Force everything to uppercase and strip out existing hyphens/non-alphanumeric chars
    let clean = rawValue.toUpperCase().replace(/[^A-Z0-9]/g, '');
    
    // 2. If the user cleared the input, let it remain empty
    if (!clean) return '';
    
    // 3. Ensure the string always starts with the core "MRN" prefix
    if (!clean.startsWith('MRN')) {
      clean = 'MRN' + clean;
    }
    
    // 4. Extract segments to build the syntax pattern string mask: MRN-XXXX-X (3 chars, 4 digits, 1 check digit)
    const prefix = clean.substring(0, 3);      // Always "MRN"
    const body = clean.substring(3, 7);        // Next 4 alphanumeric block tracking values
    const checkDigit = clean.substring(7, 8);  // Final single tracking identifier index
    
    if (checkDigit) {
      return `${prefix}-${body}-${checkDigit}`;
    } else if (body) {
      return `${prefix}-${body}`;
    }
    return prefix;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    
    // 🚀 Apply mask selectively to the medicalRecordNumber input target field
    const finalValue = name === 'medicalRecordNumber' ? applyMRNMask(value) : value;
    
    setFormData((prev) => ({ ...prev, [name]: finalValue }));
    
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy[name];
        return copy;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGlobalError(null);
    setFieldErrors({});
    setSuccessMessage(null);

    // Validate Date boundaries
    const selectedDate = new Date(formData.dateOfBirth);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (selectedDate > today) {
      setFieldErrors((prev) => ({
        ...prev,
        dateOfBirth: 'Date of birth cannot be set in a future timeframe.',
      }));
      setGlobalError('Validation Failure: Please correct the marked input constraints.');
      return;
    }

    // 🚀 Validate MRN Completeness Boundary before making API requests
    if (formData.medicalRecordNumber.length < 10) {
      setFieldErrors((prev) => ({
        ...prev,
        medicalRecordNumber: 'Incomplete MRN layout format. Must match standard sequence pattern: MRN-XXXX-X',
      }));
      setGlobalError('Validation Failure: Please correct the marked input constraints.');
      return;
    }

    setIsSubmitting(true);
    try {
      await patientService.create(formData, currentRole);
      setSuccessMessage('Patient profile successfully logged in server index.');
      setFormData({ firstName: '', lastName: '', dateOfBirth: '', medicalRecordNumber: '' });
      onPatientAdded();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setGlobalError(err.message);
        if (err.fieldErrors) {
          setFieldErrors(err.fieldErrors);
        }
      } else {
        setGlobalError(
          err instanceof Error
            ? err.message
            : 'Failed to synchronize transaction with local server database engine.',
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const fields: { key: keyof PatientInput; label: string; type: string; placeholder?: string }[] = [
    { key: 'firstName', label: 'First Name', type: 'text' },
    { key: 'lastName', label: 'Last Name', type: 'text' },
    { key: 'dateOfBirth', label: 'Date of Birth', type: 'date' },
    { key: 'medicalRecordNumber', label: 'Medical Record Number (MRN)', type: 'text', placeholder: 'e.g., MRN-1234-A' },
  ];

  return (
    <div className="bg-white shadow rounded-lg p-6 border border-gray-200 mb-8 max-w-4xl mx-auto">
      <h2 className="text-lg font-bold text-gray-900 tracking-tight mb-4">Register New Patient Profile</h2>
      
      {globalError && !Object.keys(fieldErrors).length && (
        <div className="mb-4 bg-red-50 border-l-4 border-red-400 p-3 rounded text-sm text-red-700 font-medium">
          ⚠️ {globalError}
        </div>
      )}

      {successMessage && (
        <div className="mb-4 bg-green-50 border-l-4 border-green-400 p-3 rounded text-sm text-green-700 font-medium">
          ✅ {successMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {fields.map((field) => (
          <div key={field.key}>
            <label htmlFor={field.key} className="block text-xs font-semibold text-gray-600 uppercase mb-1">
              {field.label}
            </label>
            <input
              id={field.key}
              type={field.type}
              name={field.key}
              placeholder={field.placeholder}
              required
              max={field.type === 'date' ? getTodayString() : undefined}
              // 🚀 Dynamic max length management based on your mask pattern rules (MRN-XXXX-X = 10 characters)
              maxLength={field.key === 'medicalRecordNumber' ? 10 : undefined}
              value={formData[field.key]}
              onChange={handleInputChange}
              className={`w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                fieldErrors[field.key] ? 'border-red-400 bg-red-50' : 'border-gray-300'
              }`}
            />
            {fieldErrors[field.key] && (
              <p className="text-xs text-red-600 mt-1 font-medium">{fieldErrors[field.key]}</p>
            )}
          </div>
        ))}

        <div className="sm:col-span-2 flex justify-end mt-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full sm:w-auto px-5 py-2 rounded text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition disabled:opacity-50"
          >
            {isSubmitting ? 'Processing Transaction...' : 'Commit Profile Record'}
          </button>
        </div>
      </form>
    </div>
  );
};
