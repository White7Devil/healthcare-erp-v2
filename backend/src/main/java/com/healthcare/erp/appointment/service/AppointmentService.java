package com.healthcare.erp.appointment.service;

import com.healthcare.erp.appointment.dto.AppointmentCreateDTO;
import com.healthcare.erp.appointment.dto.AppointmentResponseDTO;
import com.healthcare.erp.appointment.entity.AppointmentEntity;
import com.healthcare.erp.appointment.entity.AppointmentStatus;
import com.healthcare.erp.appointment.repository.AppointmentRepository;
import com.healthcare.erp.patient.entity.AuditLog;
import com.healthcare.erp.patient.entity.PatientEntity;
import com.healthcare.erp.patient.repository.AuditLogRepository;
import com.healthcare.erp.patient.repository.PatientRepository;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class AppointmentService {

    private final AppointmentRepository appointmentRepository;
    private final PatientRepository patientRepository;
    private final AuditLogRepository auditLogRepository;

    public AppointmentService(
            AppointmentRepository appointmentRepository,
            PatientRepository patientRepository,
            AuditLogRepository auditLogRepository
    ) {
        this.appointmentRepository = appointmentRepository;
        this.patientRepository = patientRepository;
        this.auditLogRepository = auditLogRepository;
    }

    private String getCurrentUser() {
        if (SecurityContextHolder.getContext().getAuthentication() != null) {
            return SecurityContextHolder.getContext().getAuthentication().getName();
        }
        return "SYSTEM";
    }

    @Transactional(readOnly = true)
    public List<AppointmentResponseDTO> getAllAppointments() {
        return appointmentRepository.findAllWithPatient().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Transactional
    public AppointmentResponseDTO scheduleAppointment(AppointmentCreateDTO dto) {
        if (dto.appointmentDateTime() == null || dto.appointmentDateTime().isBefore(LocalDateTime.now())) {
            throw new IllegalArgumentException("Appointment date and time must be in the future.");
        }

        PatientEntity patient = patientRepository.findById(dto.patientId())
                .orElseThrow(() -> new IllegalArgumentException("Patient with ID " + dto.patientId() + " not found."));

        // Prevent double-booking the same doctor at the exact same slot
        boolean conflict = appointmentRepository.existsByDoctorNameIgnoreCaseAndAppointmentDateTimeAndStatusNot(
                dto.doctorName().trim(),
                dto.appointmentDateTime(),
                AppointmentStatus.CANCELLED
        );
        if (conflict) {
            throw new IllegalArgumentException("Doctor " + dto.doctorName() + " is already booked at " + dto.appointmentDateTime());
        }

        AppointmentEntity appointment = new AppointmentEntity();
        appointment.setPatient(patient);
        appointment.setDoctorName(dto.doctorName().trim());
        appointment.setDepartment(dto.department().trim());
        appointment.setAppointmentDateTime(dto.appointmentDateTime());
        appointment.setStatus(AppointmentStatus.SCHEDULED);
        appointment.setNotes(dto.notes());

        AppointmentEntity saved = appointmentRepository.save(appointment);

        auditLogRepository.save(new AuditLog(
                "SCHEDULE_APPOINTMENT",
                patient.getId(),
                getCurrentUser(),
                LocalDateTime.now(),
                "Scheduled appointment #" + saved.getId() + " with Dr. " + saved.getDoctorName() + " for MRN: " + patient.getMedicalRecordNumber()
        ));

        return convertToDTO(saved);
    }

    @Transactional
    public AppointmentResponseDTO updateStatus(Long id, AppointmentStatus newStatus) {
        AppointmentEntity appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Appointment #" + id + " not found."));

        appointment.setStatus(newStatus);
        AppointmentEntity updated = appointmentRepository.save(appointment);

        auditLogRepository.save(new AuditLog(
                "UPDATE_APPOINTMENT_STATUS",
                appointment.getPatient().getId(),
                getCurrentUser(),
                LocalDateTime.now(),
                "Updated appointment #" + id + " status to " + newStatus
        ));

        return convertToDTO(updated);
    }

    @Transactional
    public void deleteAppointment(Long id) {
        AppointmentEntity appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Appointment #" + id + " not found."));

        Long patientId = appointment.getPatient().getId();
        appointmentRepository.deleteById(id);

        auditLogRepository.save(new AuditLog(
                "DELETE_APPOINTMENT",
                patientId,
                getCurrentUser(),
                LocalDateTime.now(),
                "Purged appointment #" + id + " from schedule"
        ));
    }

    private AppointmentResponseDTO convertToDTO(AppointmentEntity entity) {
        PatientEntity p = entity.getPatient();
        return new AppointmentResponseDTO(
                entity.getId(),
                p.getId(),
                p.getLastName() + ", " + p.getFirstName(),
                p.getMedicalRecordNumber(),
                entity.getDoctorName(),
                entity.getDepartment(),
                entity.getAppointmentDateTime(),
                entity.getStatus(),
                entity.getNotes()
        );
    }
}
