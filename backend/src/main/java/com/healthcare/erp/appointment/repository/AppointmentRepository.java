package com.healthcare.erp.appointment.repository;

import com.healthcare.erp.appointment.entity.AppointmentEntity;
import com.healthcare.erp.appointment.entity.AppointmentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface AppointmentRepository extends JpaRepository<AppointmentEntity, Long> {

    @Query("SELECT a FROM AppointmentEntity a JOIN FETCH a.patient ORDER BY a.appointmentDateTime ASC")
    List<AppointmentEntity> findAllWithPatient();

    boolean existsByDoctorNameIgnoreCaseAndAppointmentDateTimeAndStatusNot(
            String doctorName,
            LocalDateTime appointmentDateTime,
            AppointmentStatus status
    );
}
