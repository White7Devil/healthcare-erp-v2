//const API_BASE = "http://localhost:8080/api/v1";
const API_BASE = import.meta.env.VITE_API_URL || "/api/v1";


export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors?: Record<string, string>;

  constructor(status: number, message: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export interface Patient {
  id: number;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  medicalRecordNumber: string;
}

export interface CreatePatientInput {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  medicalRecordNumber: string;
}

export type UserRole = "clerk" | "admin";

// 🚀 FIXED: Added role parameter to execute dynamic role switching credentials
export async function request<T>(path: string, init: RequestInit = {}, role: UserRole = "clerk"): Promise<T> {
  const username = role;
  const password = role === 'admin' ? 'admin-dev-password' : 'clerk-dev-password';
  const authHeader = "Basic " + btoa(`${username}:${password}`);

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      "Authorization": authHeader,
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    let fieldErrors: Record<string, string> | undefined;
    try {
      const problem = await response.json();
      if (typeof problem.detail === "string") message = problem.detail;
      if (problem.errors) fieldErrors = problem.errors;
    } catch {
      // Fallback defaults
    }
    throw new ApiError(response.status, message, fieldErrors);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}
export type AppointmentStatus = 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';

export interface Appointment {
  id: number;
  patientId: number;
  patientName: string;
  patientMrn: string;
  doctorName: string;
  department: string;
  appointmentDateTime: string;
  status: AppointmentStatus;
  notes?: string;
}

export interface CreateAppointmentInput {
  patientId: number;
  doctorName: string;
  department: string;
  appointmentDateTime: string;
  notes?: string;
}

export interface AuditLogEntry {
  id: number;
  action: string;
  patientId?: number;
  performedBy: string;
  timestamp: string;
  details: string;
}
