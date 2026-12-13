package com.healthcare.erp.appointment.dto;

import java.time.LocalDateTime;

public record AppointmentCreateDTO(
        Long patientId,
        String doctorName,
        String department,
        LocalDateTime appointmentDateTime,
        String notes
) {}
