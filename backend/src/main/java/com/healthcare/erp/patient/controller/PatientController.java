package com.healthcare.erp.patient.controller;

// 🚀 Ensure these explicit imports are accurate at the top of your controller:
import com.healthcare.erp.patient.dto.PatientCreateDTO;
import com.healthcare.erp.patient.dto.PatientResponseDTO;
import com.healthcare.erp.patient.service.PatientService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/v1/patients")
@CrossOrigin(origins = {"http://localhost:5173", "http://localhost:5174"})
public class PatientController {

    private final PatientService patientService;

    public PatientController(PatientService patientService) {
        this.patientService = patientService;
    }

    // Add these required imports at the top if they are missing:
    // import org.springframework.web.bind.annotation.PutMapping;

    // 🚀 3. Add the Single Record GET Endpoint
    @GetMapping("/{id}")
    public ResponseEntity<PatientResponseDTO> getPatientById(@PathVariable Long id) {
        return ResponseEntity.ok(patientService.getPatientById(id));
    }

    // 🚀 4. Add the Record Mutation PUT Endpoint
    @PutMapping("/{id}")
    public ResponseEntity<PatientResponseDTO> updatePatient(@PathVariable Long id, @RequestBody PatientCreateDTO patientCreateDTO) {
        PatientResponseDTO updatedPatient = patientService.updatePatient(id, patientCreateDTO);
        return ResponseEntity.ok(updatedPatient);
    }


    @GetMapping
    public ResponseEntity<List<PatientResponseDTO>> getAllPatients() {
        return ResponseEntity.ok(patientService.getAllPatients());
    }

    @PostMapping
    public ResponseEntity<PatientResponseDTO> createPatient(@RequestBody PatientCreateDTO patientCreateDTO) {
        return new ResponseEntity<>(patientService.createPatient(patientCreateDTO), HttpStatus.CREATED);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletePatient(@PathVariable Long id) {
        patientService.deletePatientById(id);
        return ResponseEntity.noContent().build();
    }
}
