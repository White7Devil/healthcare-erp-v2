# Existing data model

This inventory documents the current entity mapping and DTO shape; it does not propose a schema redesign.

## `PatientEntity` — `patients`

Source: `backend/src/main/java/com/healthcare/erp/patient/entity/PatientEntity.java`.

| Field | Java type | Column/mapping | Constraints |
|---|---|---|---|
| `id` | `Long` | `id` | Primary key; identity-generated |
| `firstName` | `String` | `first_name` | Not null; length 100 |
| `lastName` | `String` | `last_name` | Not null; length 100 |
| `dateOfBirth` | `LocalDate` | `date_of_birth` | Not null; SQL date type inferred by JPA |
| `medicalRecordNumber` | `String` | `medical_record_number` | Not null; length 32; unique constraint `uk_patients_mrn` |

## `AuditLog` — `audit_logs`

Source: `backend/src/main/java/com/healthcare/erp/patient/entity/AuditLog.java`.

| Field | Java type | Column/mapping | Constraints |
|---|---|---|---|
| `id` | `Long` | `id` | Primary key; identity-generated |
| `action` | `String` | `action` | Not null |
| `patientId` | `Long` | `patient_id` | Nullable; plain scalar, no JPA relationship or declared foreign key |
| `performedBy` | `String` | `performed_by` | Not null |
| `timestamp` | `LocalDateTime` | `timestamp` | Not null |
| `details` | `String` | `details` | Nullable; length 500 |

## Relationships and transaction behavior

- No entity relationship annotations are declared. `AuditLog.patientId` is a scalar ID, not a `@ManyToOne` relationship.
- Patient CRUD service methods are transactional. `PatientService.logActivity` is marked `REQUIRES_NEW` and writes audit rows independently; its current implementation catches audit exceptions and writes a message to standard error.
- Read, create, and delete operations call this activity logger.
- Hibernate schema behavior is configured with `spring.jpa.hibernate.ddl-auto=update`.

## DTO/API model

- `PatientCreateDTO`: `id`, `firstName`, `lastName`, `dateOfBirth`, `medicalRecordNumber`.
- `PatientResponseDTO`: same five fields.
- Frontend patient data mirrors those fields; `dateOfBirth` is represented as an ISO date string (`YYYY-MM-DD`).
- No Jakarta Bean Validation annotations are present on `PatientCreateDTO`; the controller’s request-body parameter is not annotated with `@Valid`.

## Key entities

- `PatientEntity` — persisted patient identity, names, birth date, and unique MRN.
- `AuditLog` — action, actor, optional patient identifier, timestamp, and details for patient activity.
