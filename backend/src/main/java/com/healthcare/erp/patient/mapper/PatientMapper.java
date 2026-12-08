package com.healthcare.erp.patient.mapper;

import com.healthcare.erp.patient.dto.PatientCreateDTO;
import com.healthcare.erp.patient.entity.PatientEntity;
import org.springframework.stereotype.Component;

@Component
public class PatientMapper {

    public PatientCreateDTO toDto(PatientEntity entity) {
        return new PatientCreateDTO(
                entity.getId(),
                entity.getFirstName(),
                entity.getLastName(),
                entity.getDateOfBirth(),
                entity.getMedicalRecordNumber()
        );
    }

    public PatientEntity toEntity(PatientCreateDTO dto) {
        return new PatientEntity(
                dto.firstName().trim(),
                dto.lastName().trim(),
                dto.dateOfBirth(),
                dto.medicalRecordNumber().trim().toUpperCase()
        );
    }

    public void copyInto(PatientCreateDTO dto, PatientEntity entity) {
        entity.setFirstName(dto.firstName().trim());
        entity.setLastName(dto.lastName().trim());
        entity.setDateOfBirth(dto.dateOfBirth());
        entity.setMedicalRecordNumber(dto.medicalRecordNumber().trim().toUpperCase());
    }
}
