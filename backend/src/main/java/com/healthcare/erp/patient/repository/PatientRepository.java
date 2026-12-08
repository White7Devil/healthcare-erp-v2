package com.healthcare.erp.patient.repository;

import com.healthcare.erp.patient.entity.PatientEntity;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PatientRepository extends JpaRepository<PatientEntity, Long> {

    boolean existsByMedicalRecordNumber(String medicalRecordNumber);

    Optional<PatientEntity> findByMedicalRecordNumber(String medicalRecordNumber);
}
