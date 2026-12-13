package com.healthcare.erp.appointment.dto;

import com.healthcare.erp.appointment.entity.AppointmentStatus;
import java.time.LocalDateTime;

public record AppointmentResponseDTO(
        Long id,
        Long patientId,
        String patientName,
        String patientMrn,
        String doctorName,
        String department,
        LocalDateTime appointmentDateTime,
        AppointmentStatus status,
        String notes
) {}
