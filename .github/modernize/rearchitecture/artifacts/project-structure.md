# Project structure

## Project classification

Full-stack healthcare ERP application with separately run frontend and backend components and a PostgreSQL database service. It is not configured as a package-manager workspace or a multi-module Maven build.

## Top-level modules

- `frontend/` — React single-page application, TypeScript, Vite, Tailwind CSS.
- `backend/` — Java/Spring Boot REST API with Spring Data JPA and Spring Security.
- `docker-compose.yml` — local PostgreSQL 16 and pgAdmin services with a named database volume.
- `tools/healthcare-erp.postman_collection.json` — API request collection.
- `README.md` — local run instructions and declared stack/runtime requirements.

## Entrypoints and routing

- Frontend document: `frontend/index.html`; Vite loads `frontend/src/main.tsx`.
- Frontend entrypoint: `frontend/src/main.tsx` mounts React in `StrictMode` and `BrowserRouter`.
- Frontend router: `frontend/src/App.tsx`; `/` renders `Dashboard`, `/patients` renders `PatientRegistry`, and unmatched paths redirect to `/`.
- Backend entrypoint: `backend/src/main/java/com/healthcare/erp/HealthcareErpApplication.java`.
- Backend patient API: `PatientController` maps the `/api/v1/patients` collection with GET and POST; DELETE uses `/{id}`.
- Database and pgAdmin are declared in root `docker-compose.yml`.

## Layers and observed source counts

Counts below are source/configuration files from the workspace inventory, excluding generated `backend/target` and installed frontend dependencies.

| Component | Layer/package | Files |
|---|---|---:|
| Backend Java | `com.healthcare.erp` application entrypoint | 1 |
| Backend Java | `patient.controller` | 1 |
| Backend Java | `patient.dto` | 2 |
| Backend Java | `patient.entity` | 2 |
| Backend Java | `patient.exception` | 3 |
| Backend Java | `patient.mapper` | 1 |
| Backend Java | `patient.mapper.config` (contains security configuration) | 1 |
| Backend Java | `patient.repository` | 2 |
| Backend Java | `patient.service` | 1 |
| Backend | `src/main/resources` | 1 |
| Frontend | `src/pages` | 2 |
| Frontend | `src/components` | 3 |
| Frontend | `src/hooks` | 1 |
| Frontend | `src/services` | 2 |
| Frontend | `src/types` | 1 |
| Frontend | `src` root (app, entrypoint, styles, Vite declarations) | 4 |

The backend has controller/service/repository/entity/DTO/exception packages. The frontend separates pages, reusable components, a data hook, API services, and patient types. `PatientList.tsx` exists but is not imported by the current route/page tree; patient listing is rendered inline in `PatientRegistry.tsx`.

## Key configuration files

- `backend/pom.xml` — Spring Boot parent, Java version, backend dependencies, Spring Boot Maven plugin.
- `backend/src/main/resources/application.properties` — server port, datasource, JPA/Hibernate, Jackson, server error behavior, and security password property names.
- `frontend/package.json` and `package-lock.json` — npm scripts, direct dependencies, and resolved dependency versions.
- `frontend/tsconfig.json` — strict TypeScript compiler settings.
- `frontend/vite.config.ts` — React/Tailwind plugins, dev port, and `/api` proxy configuration.
- `frontend/src/index.css` — Tailwind import, theme tokens, and base typography/colors.
- `docker-compose.yml` — PostgreSQL and pgAdmin images, ports, environment, and persistence volume.

## Observed configuration alignment

The README and Compose file describe database `healthcare_erp` and user `erp_user`, while `application.properties` points to database `healthcare_erp_v2` and user `postgres`. These settings do not describe the same database connection.

The frontend API client constructs absolute URLs at `http://localhost:8080/api/v1`; the Vite config separately defines a `/api` proxy. Absolute API URLs do not use that relative-path proxy. The backend has CORS configuration for the listed frontend development origins.
