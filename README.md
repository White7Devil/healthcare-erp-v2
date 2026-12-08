# Healthcare ERP

Stack: React 19 + TypeScript 5 + Vite + Tailwind 4 | Java 21 + Spring Boot 3.5 + Spring Data JPA + Spring Security 6 | PostgreSQL

## Run locally
1. Database + pgAdmin:  `docker compose up -d`
   - pgAdmin: http://localhost:5050 (dev@healthcare-erp.local / pgadmin_password)
   - Register server: host `postgres`, port 5432, db `healthcare_erp`, user `erp_user`, password `erp_password`
2. Backend:   `cd backend && mvn spring-boot:run`
3. Frontend:  `cd frontend && npm install && npm run dev`   (http://localhost:5173)
4. Postman:   import `tools/healthcare-erp.postman_collection.json` (Basic auth: admin / admin-dev-password)

Dev users: `clerk` (read/create/update) and `admin` (also delete). Passwords are placeholders in application.properties.

Requires JDK 21, Maven 3.9+, Node 20+.

## Project documentation

See [docs/PROJECT_GUIDE.md](docs/PROJECT_GUIDE.md) for the architecture, API, data model, security behavior, local setup, and known configuration differences. Source-anchored architecture analysis artifacts are in `.github/modernize/rearchitecture/artifacts/`.
