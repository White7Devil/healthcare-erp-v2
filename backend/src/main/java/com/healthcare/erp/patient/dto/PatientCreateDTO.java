package com.healthcare.erp.patient.dto;

import java.time.LocalDate;

/**
 * Data Transfer Object for mapping patient payload streams.
 */
public record PatientCreateDTO(
        Long id,
        String firstName,
        String lastName,
        LocalDate dateOfBirth,
        String medicalRecordNumber
) {}
