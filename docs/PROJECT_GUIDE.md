# Healthcare ERP project guide

This guide documents the project as it exists in the source tree. It describes current behavior and configuration, including known differences between files; it does not imply that mismatched configuration has been fixed.

## What this project contains

Healthcare ERP is a full-stack application with three runtime parts:

1. A React single-page frontend in `frontend/`.
2. A Spring Boot REST API in `backend/`.
3. A PostgreSQL database, optionally started with pgAdmin from the root `docker-compose.yml`.

The Postman collection is in `tools/healthcare-erp.postman_collection.json`. The backend and frontend are separate applications rather than a single workspace or multi-module build.

## Architecture and request flow

```text
Browser
  └─ React Router
      ├─ Dashboard (/)
      └─ Patient Registry (/patients)
          ├─ useFetchPatients hook
          ├─ Patient form and registry actions
          └─ patientService → apiClient
                 └─ HTTP Basic REST calls
                     └─ Spring Security → PatientController
                         └─ PatientService
                             ├─ PatientRepository → patients
                             └─ AuditLogRepository → audit_logs
```

### Frontend

- `frontend/index.html` loads the Vite entrypoint `frontend/src/main.tsx`.
- `main.tsx` mounts React in `StrictMode` and `BrowserRouter`.
- `App.tsx` declares `/` (Dashboard), `/patients` (Patient Registry), and a fallback redirect to `/`.
- `components/AppLayout.tsx` provides shared navigation and page layout.
- `pages/Dashboard.tsx` requests the patient collection and shows a count, loading indicator, or unavailable state.
- `pages/PatientRegistry.tsx` handles role selection, list refresh, delete actions, and CSV export.
- `components/PatientForm.tsx` submits new patients and reports success, server validation errors, and future-date errors.
- `hooks/useFetchPatients.ts` loads the patient list and exposes `patients`, `isLoading`, `error`, and `refetch`.
- `services/patientService.ts` wraps list, create, and delete operations; `services/apiClient.ts` sends requests and maps HTTP errors to `ApiError`.
- `components/PatientList.tsx` is present but is not used by the current page route; the registry renders its table directly.

### Backend

The backend follows controller → service → repository → JPA entity layering:

- `HealthcareErpApplication` starts Spring Boot and component scanning.
- `patient/controller/PatientController` exposes the HTTP API.
- `patient/service/PatientService` implements patient operations and activity logging.
- `patient/repository` contains Spring Data JPA repositories for patients and audit logs.
- `patient/entity` defines `PatientEntity` and `AuditLog`.
- `patient/dto` defines create and response payload records.
- `patient/exception/GlobalExceptionHandler` maps exceptions to RFC 7807 `ProblemDetail` responses.
- `patient/mapper/PatientMapper` contains conversion helpers. The current service performs its own response mapping; the mapper is not called by `PatientService`.
- `patient/mapper/config/SecurityConfig` contains the Spring Security and CORS configuration.

## API reference

Base path: `/api/v1`. The backend listens on port `8080`.

| Method | Path | Authorization | Success response |
|---|---|---|---|
| `GET` | `/patients` | `CLERK` or `ADMIN` | `200`, array of patient response records |
| `GET` | `/patients/{id}` | Any authenticated role | `200`, patient response record |
| `POST` | `/patients` | `CLERK` or `ADMIN` | `201`, created patient response record |
| `PUT` | `/patients/{id}` | Any authenticated role | `200`, updated patient response record |
| `DELETE` | `/patients/{id}` | `ADMIN` | `204`, no body |

`PatientCreateDTO` declares `id`, `firstName`, `lastName`, `dateOfBirth`, and `medicalRecordNumber`. The create service reads the four patient fields and does not use the submitted ID. `PatientResponseDTO` contains all five fields. The date is a `LocalDate` on the backend and an ISO `YYYY-MM-DD` string in the frontend.

The Postman collection also includes GET-by-ID and PUT examples, which are implemented by the current controller and service.

### Error behavior

- `GlobalExceptionHandler` returns `404` for `ResourceNotFoundException`, `409` for `DuplicateResourceException`, and `400` with field errors for `MethodArgumentNotValidException`.
- The current patient service throws `IllegalArgumentException` for duplicate MRNs and missing patient IDs. These are not handled by the dedicated exception handlers and therefore reach the generic handler, which logs the exception and returns a generic `500` ProblemDetail.
- The validation exception handler exists, but the patient create controller argument is not annotated with `@Valid`, and the DTO has no Bean Validation constraints.
- Unexpected errors return generic client text; the exception details are logged server-side.

## Data model

Hibernate maps the entities to the following tables. Schema generation is configured with `spring.jpa.hibernate.ddl-auto=update`.

### `patients`

| Property | Type | Database mapping |
|---|---|---|
| `id` | `Long` | Identity-generated primary key |
| `firstName` | `String` | `first_name`, required, max length 100 |
| `lastName` | `String` | `last_name`, required, max length 100 |
| `dateOfBirth` | `LocalDate` | `date_of_birth`, required |
| `medicalRecordNumber` | `String` | `medical_record_number`, required, max length 32, unique constraint `uk_patients_mrn` |

### `audit_logs`

| Property | Type | Database mapping |
|---|---|---|
| `id` | `Long` | Identity-generated primary key |
| `action` | `String` | Required |
| `patientId` | `Long` | Nullable scalar column `patient_id`; no JPA relationship is declared |
| `performedBy` | `String` | Required column `performed_by` |
| `timestamp` | `LocalDateTime` | Required |
| `details` | `String` | Nullable, max length 500 |

No JPA entity relationships are declared. Audit `patientId` is not an entity association or declared foreign key.

### Transactions and audit records

List, create, and delete service methods are transactional. Activity rows for `READ_ALL_REGISTRY`, `CREATE_PATIENT`, and `DELETE_PATIENT` are written through `logActivity`, which is annotated `REQUIRES_NEW`. Audit exceptions are caught and written to standard error so they do not propagate through the primary operation.

## Authentication and authorization

- The backend uses Spring Security HTTP Basic with in-memory `clerk` and `admin` users. Their password values are supplied through application properties.
- GET and POST patient routes accept either role; DELETE accepts only `ADMIN`.
- The frontend registry offers Clerk and Admin role modes and passes the selected role to patient operations.
- The browser API client constructs Basic authorization credentials for the selected development role. These are development-only credentials, not an end-user authentication flow.
- Backend CORS is configured for the frontend development origins `http://localhost:5173` and `http://localhost:5174`, with GET, POST, PUT, DELETE, and OPTIONS methods.
- CSRF is disabled in the current security configuration.

## Technology and build

### Backend

- Java 21, Maven, Spring Boot `3.5.6`.
- Spring Boot starters: Web, Data JPA, Validation, and Security. Dependency versions are managed by the Spring Boot parent.
- PostgreSQL JDBC driver at runtime; Spring Boot Test and Spring Security Test in test scope.
- Server port `8080`; JPA open-in-view disabled; Hibernate JDBC timezone set to UTC; SQL logging enabled.

### Frontend

Resolved direct versions from `frontend/package-lock.json`:

| Package | Version |
|---|---:|
| React / React DOM | 19.3.1 |
| React Router DOM | 7.18.4 |
| Vite | 6.4.5 |
| TypeScript | 5.9.3 |
| Tailwind CSS / `@tailwindcss/vite` | 4.3.3 |
| Vite React plugin | 4.7.0 |
| React type packages | 19.3.0 |

TypeScript uses strict checking and targets ES2022. Available npm scripts are `dev`, `build` (TypeScript check followed by Vite production build), and `preview`. No test or lint script is declared in `package.json`.

### Local database tools

- Compose starts `postgres:16` on host port `5432` and `dpage/pgadmin4:latest` on port `5050`.
- Compose stores database files in the named volume `pgdata`.
- No database migration framework or migration scripts were found in the inspected project tree.

## Local development

Prerequisites stated by the project: JDK 21, Maven 3.9+, and Node 20+.

1. Start the Compose database and pgAdmin services: `docker compose up -d`.
2. Start the backend from `backend/`: `mvn spring-boot:run`.
3. Install frontend dependencies and start Vite from `frontend/`: `npm install`, then `npm run dev`.
4. The frontend is served on `http://localhost:5173`; the API is configured for `http://localhost:8080`.
5. To build the frontend, run `npm run build` in `frontend/`.
6. API examples are available in `tools/healthcare-erp.postman_collection.json`; use the role credentials configured for the local backend.

### Configuration differences to resolve when starting locally

These are observed differences between project files, not documentation defaults:

1. The root Compose service creates database `healthcare_erp` with user `erp_user`. The README's pgAdmin instructions also name those values.
2. `backend/src/main/resources/application.properties` instead points to database `healthcare_erp_v2` with user `postgres`.
3. The application datasource and Compose service therefore do not identify the same database/user. Align the local datasource configuration with the database that is actually running before expecting the backend to connect.
4. `frontend/src/services/apiClient.ts` builds absolute requests to `http://localhost:8080/api/v1`. Vite's `/api` proxy in `frontend/vite.config.ts` only applies to relative `/api` requests, so it is bypassed by the current API client. Backend CORS is configured separately.
5. The Vite proxy also declares a development Basic Authorization header. Since the current API client sends its own Authorization header to its absolute URL, that proxy header is not the path used by the current client.
6. The Postman collection documents GET-by-ID and PUT examples that do not have corresponding controller methods in the inspected backend source.

## Repository map

```text
backend/
  pom.xml
  src/main/java/com/healthcare/erp/
    HealthcareErpApplication.java
    patient/
      controller/  dto/  entity/  exception/
      mapper/      repository/  service/
  src/main/resources/application.properties
frontend/
  package.json  package-lock.json  tsconfig.json  vite.config.ts
  src/
    App.tsx  main.tsx  index.css
    components/  hooks/  pages/  services/  types/
docker-compose.yml
tools/healthcare-erp.postman_collection.json
```

The frontend source inventory includes 2 pages, 3 components, 1 hook, 2 service modules, and 1 patient type module. The backend includes the application entrypoint and patient controller, DTO, entity, exception, mapper, repository, and service packages.

## Architecture analysis artifacts

Source-anchored architecture artifacts are maintained under `.github/modernize/rearchitecture/artifacts/`:

- `architecture_index.md` — implementation guide and artifact navigation.
- `project-structure.md`, `tech-stack.md`, `data-model.md` — global project, stack, and persistence descriptions.
- `unit_graph.yaml` — frontend page and backend API units, dependencies, and shared references.
- `wire_contracts.yaml` — current patient REST contracts.
- `shared_modules.yaml` — code referenced by more than one unit.
- `cross_unit_state.yaml` — currently empty; no implicit cross-unit state flow was identified in static source inspection.
- `units/<unit>/behavior.yaml`, `bindings.yaml`, and `unit_decomposition.yaml` — per-unit behavior, framework wiring, and advisory split candidates. Decomposition files use `commit: false`.

The analysis was static. It did not establish runtime database connectivity or verify API behavior against a running deployment.
