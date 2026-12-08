/** Mirrors the backend PatientDTO. dateOfBirth is an ISO date (YYYY-MM-DD). */
export interface Patient {
  id: number;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  medicalRecordNumber: string;
}

export type PatientInput = Omit<Patient, "id">;
