# Healthcare ERP

**Stack:** React 19 + TypeScript 5 + Vite + Tailwind CSS 4 | Java 21+ + Spring Boot 3.5 + Spring Data JPA + Spring Security 6 | PostgreSQL

## Key Features
* **Patient Registry (EMR):** Full CRUD operations with real-time MRN input masking (`MRN-XXXX-X`), future-date validation, inline row editing, live search, column sorting, and filtered CSV report exports.
* **Clinical Appointments Schedule:** Relational appointment booking linked to registered patients, doctor double-booking conflict detection, status workflows (`SCHEDULED`, `COMPLETED`, `CANCELLED`), and status filtering.
* **Role-Based Access Control (RBAC):** Spring Security 6 HTTP Basic authentication enforcing `clerk` (read/create/update) and `admin` (full access including delete & audit log inspection) roles, complete with a live UI context switcher.
* **Compliance Audit Trail & Error Handling:** Automated transactional logging (`audit_logs`) for clinical actions and RFC 7807 `ProblemDetail` validation responses.

## Run Locally (Native Windows Setup)
1. **Database:** Create a PostgreSQL database named `healthcare_erp_v2` (default user `postgres`).
2. **Backend:**
   ```bash
   cd backend
   mvn spring-boot:run
   ```
   *(Runs on `http://localhost:8080`)*
3. **Frontend:**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   *(Runs on `http://localhost:5173`)*

## Dev Credentials
* **Clerk Role:** `clerk` / `clerk-dev-password` *(Read, Create, Update)*
* **Admin Role:** `admin` / `admin-dev-password` *(Full Access + Delete + Audit Logs)*
