# Technology stack

## Languages and runtime requirements

- Backend language: Java; Maven parent config sets Java 21.
- Frontend language: TypeScript/TSX; `tsconfig.json` targets ES2022 with strict checking.
- README runtime requirements: JDK 21, Maven 3.9+, Node 20+.
- Frontend package does not declare a Node `engines` constraint.

## Backend

- Spring Boot parent: `3.5.6`.
- Spring Boot starters: Web, Data JPA, Validation, Security; versions are managed by the Spring Boot parent and are not individually pinned in `pom.xml`.
- PostgreSQL JDBC driver: runtime scope; version managed by the Spring Boot parent.
- Spring Boot Test and Spring Security Test: test scope.
- Maven plugin: Spring Boot Maven plugin, version managed by parent.
- Backend persistence: Spring Data JPA/Hibernate with PostgreSQL; `ddl-auto=update`, `open-in-view=false`, JDBC timezone UTC, SQL logging enabled.
- Backend authentication: Spring Security HTTP Basic with in-memory `clerk` and `admin` identities configured through application properties.
- Server port: 8080.

## Frontend

Resolved direct versions from `package-lock.json`:

| Package | Locked version | Role |
|---|---:|---|
| `react` | 19.3.1 | UI runtime |
| `react-dom` | 19.3.1 | DOM renderer |
| `react-router-dom` | 7.18.4 | Client routing |
| `@tailwindcss/vite` | 4.3.3 | Tailwind/Vite integration |
| `@types/react` | 19.3.0 | React types |
| `@types/react-dom` | 19.3.0 | React DOM types |
| `@vitejs/plugin-react` | 4.7.0 | Vite React integration |
| `tailwindcss` | 4.3.3 | Styling |
| `typescript` | 5.9.3 | TypeScript compiler |
| `vite` | 6.4.5 | Development server and bundler |

Scripts: `dev`, `build` (`tsc --noEmit && vite build`), and `preview`. No test or lint script is declared in `package.json`.

## Database and local tooling

- Compose image: `postgres:16`.
- Compose pgAdmin image: `dpage/pgadmin4:latest` (floating tag).
- Postman collection schema: v2.1.0.
- No migration framework or schema migration files were present in the inspected project inventory.

## Integration/runtime observations

- `frontend/src/services/apiClient.ts` targets `http://localhost:8080/api/v1` directly. `vite.config.ts` also declares an `/api` proxy to port 8080; the client’s absolute URL does not traverse this proxy.
- README/Compose database settings (`healthcare_erp`, `erp_user`) differ from datasource settings (`healthcare_erp_v2`, `postgres`) in `application.properties`.
- The Postman collection lists GET-by-ID and PUT patient operations; the inspected `PatientController` defines GET collection, POST collection, and DELETE-by-ID only.
- The frontend and Postman collection contain development Basic-auth credential values. Backend password values in the inspected properties view were redacted and are not reproduced here.
