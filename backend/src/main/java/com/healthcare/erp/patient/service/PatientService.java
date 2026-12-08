package com.healthcare.erp.patient.service;

import com.healthcare.erp.patient.dto.PatientCreateDTO;
import com.healthcare.erp.patient.dto.PatientResponseDTO;
import com.healthcare.erp.patient.entity.AuditLog;
import com.healthcare.erp.patient.entity.PatientEntity;
import com.healthcare.erp.patient.repository.AuditLogRepository;
import com.healthcare.erp.patient.repository.PatientRepository;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class PatientService {

    private final PatientRepository patientRepository;
    private final AuditLogRepository auditLogRepository;

    public PatientService(PatientRepository patientRepository, AuditLogRepository auditLogRepository) {
        this.patientRepository = patientRepository;
        this.auditLogRepository = auditLogRepository;
    }

    private String getCurrentUser() {
        if (SecurityContextHolder.getContext().getAuthentication() != null) {
            return SecurityContextHolder.getContext().getAuthentication().getName();
        }
        return "SYSTEM";
    }

    // Helper method to write down logging records safely without breaking the main query runtime thread context
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void logActivity(String action, Long patientId, String details) {
        try {
            auditLogRepository.save(new AuditLog(action, patientId, getCurrentUser(), LocalDateTime.now(), details));
        } catch (Exception e) {
            // Soft catch to prevent logging faults from dropping critical user display data
            System.err.println("Auditing engine failed to append record log trace: " + e.getMessage());
        }
    }

    // 🚀 FIXED: Cleared 'readOnly = true' constraints to allow initial tables/sequences layout schemas generation
    @Transactional
    public List<PatientResponseDTO> getAllPatients() {
        List<PatientResponseDTO> list = patientRepository.findAll().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());

        logActivity("READ_ALL_REGISTRY", null, "Fetched complete active registry row count: " + list.size());
        return list;
    }

    @Transactional
    public PatientResponseDTO createPatient(PatientCreateDTO dto) {
        if (patientRepository.existsByMedicalRecordNumber(dto.medicalRecordNumber())) {
            throw new IllegalArgumentException("Patient with MRN " + dto.medicalRecordNumber() + " already exists.");
        }

        PatientEntity patient = new PatientEntity();
        patient.setFirstName(dto.firstName());
        patient.setLastName(dto.lastName());
        patient.setDateOfBirth(dto.dateOfBirth());
        patient.setMedicalRecordNumber(dto.medicalRecordNumber());

        PatientEntity savedPatient = patientRepository.save(patient);

        logActivity("CREATE_PATIENT", savedPatient.getId(), "Registered new patient MRN index: " + savedPatient.getMedicalRecordNumber());

        return convertToDTO(savedPatient);
    }

    @Transactional
    public void deletePatientById(Long id) {
        PatientEntity patient = patientRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Patient record with ID " + id + " does not exist."));

        String mrn = patient.getMedicalRecordNumber();
        patientRepository.deleteById(id);

        logActivity("DELETE_PATIENT", id, "Purged medical record profile for historical MRN index: " + mrn);
    }
    // 🚀 1. Implement Service Query Logic for an Individual Record
    @Transactional(readOnly = true)
    public PatientResponseDTO getPatientById(Long id) {
        PatientEntity patient = patientRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Patient record with ID " + id + " does not exist."));

        logActivity("READ_PATIENT_BY_ID", id, "Fetched record details for patient: " + patient.getMedicalRecordNumber());
        return convertToDTO(patient);
    }

    // 🚀 2. Implement Service Update Logic with Conflict Resolution
    @Transactional
    public PatientResponseDTO updatePatient(Long id, PatientCreateDTO dto) {
        PatientEntity patient = patientRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Patient record with ID " + id + " does not exist."));

        // Check if the updated MRN is taken by a different patient record entirely
        patientRepository.findByMedicalRecordNumber(dto.medicalRecordNumber())
                .ifPresent(existingPatient -> {
                    if (!existingPatient.getId().equals(id)) {
                        throw new IllegalArgumentException("Conflict: Medical Record Number " + dto.medicalRecordNumber() + " is already assigned to another profile.");
                    }
                });

        // Mutate fields cleanly
        patient.setFirstName(dto.firstName());
        patient.setLastName(dto.lastName());
        patient.setDateOfBirth(dto.dateOfBirth());
        patient.setMedicalRecordNumber(dto.medicalRecordNumber());

        PatientEntity updatedPatient = patientRepository.save(patient);

        // Register transactional audit trail entry inside Postgres tables
        auditLogRepository.save(new AuditLog(
                "UPDATE_PATIENT",
                id,
                getCurrentUser(),
                LocalDateTime.now(),
                "Modified record details for MRN index: " + updatedPatient.getMedicalRecordNumber()
        ));

        return convertToDTO(updatedPatient);
    }

    private PatientResponseDTO convertToDTO(PatientEntity patient) {
        return new PatientResponseDTO(
                patient.getId(),
                patient.getFirstName(),
                patient.getLastName(),
                patient.getDateOfBirth(),
                patient.getMedicalRecordNumber()
        );
    }
}
