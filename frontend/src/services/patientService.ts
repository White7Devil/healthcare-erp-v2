import { request } from "./apiClient";
import type { UserRole, Patient } from "./apiClient";
import type { PatientInput } from "../types/patient";

export const patientService = {
  /**
   * Fetches the complete patient database registry array map.
   */
  getAll: async (role: UserRole): Promise<Patient[]> => {
    return request<Patient[]>("/patients", { method: "GET" }, role);
  },

  /**
   * 🚀 NEW: Fetches an individual patient profile by its primary ID index.
   */
  getById: async (id: number, role: UserRole): Promise<Patient> => {
    return request<Patient>(`/patients/${id}`, { method: "GET" }, role);
  },

  /**
   * Dispatches a new patient profile payload mapping record.
   */
  create: async (input: PatientInput, role: UserRole): Promise<Patient> => {
    return request<Patient>("/patients", {
      method: "POST",
      body: JSON.stringify(input),
    }, role);
  },

  /**
   * 🚀 NEW: Dispatches changes to alter an existing medical file record (PUT request execution).
   */
  update: async (id: number, input: PatientInput, role: UserRole): Promise<Patient> => {
    return request<Patient>(`/patients/${id}`, {
      method: "PUT",
      body: JSON.stringify(input),
    }, role);
  },

  /**
   * Purges an entity record context index out of persistence memory.
   */
  delete: async (id: number, role: UserRole): Promise<void> => {
    return request<void>(`/patients/${id}`, { method: "DELETE" }, role);
  },
};
