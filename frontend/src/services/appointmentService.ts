import { request, type UserRole, type Appointment, type CreateAppointmentInput, type AppointmentStatus } from "./apiClient";

export const appointmentService = {
  getAll: async (role: UserRole): Promise<Appointment[]> => {
    return request<Appointment[]>("/appointments", { method: "GET" }, role);
  },

  schedule: async (input: CreateAppointmentInput, role: UserRole): Promise<Appointment> => {
    return request<Appointment>("/appointments", {
      method: "POST",
      body: JSON.stringify(input),
    }, role);
  },

  updateStatus: async (id: number, status: AppointmentStatus, role: UserRole): Promise<Appointment> => {
    return request<Appointment>(`/appointments/${id}/status?status=${status}`, {
      method: "PATCH",
    }, role);
  },

  delete: async (id: number, role: UserRole): Promise<void> => {
    return request<void>(`/appointments/${id}`, { method: "DELETE" }, role);
  },
};
