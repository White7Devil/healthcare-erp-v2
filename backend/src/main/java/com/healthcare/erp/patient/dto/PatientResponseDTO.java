package com.healthcare.erp.patient.dto;

import java.time.LocalDate;

/**
 * Enterprise Data Transfer Object (Egress Schema)
 * Safely wraps relational rows for public API transmission without leaking database internals.
 */
public record PatientResponseDTO(
        Long id,
        String firstName,
        String lastName,
        LocalDate dateOfBirth,
        String medicalRecordNumber
) {}
