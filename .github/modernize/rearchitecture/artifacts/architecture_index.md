# Architecture implementation index

This index was produced for the full Healthcare ERP project. No migration target or rewrite acceptance criteria were specified; `migration_boundary.yaml` is therefore not produced. No deliberate partial-migration seam was specified or inferred; `seams.yaml` is omitted.

## Implementation Guide

This index is not the full contract. Do not implement from this file alone; follow the artifact paths below.

### Global artifacts

- `unit_graph.yaml` — all workers: entrypoints, triggers, source anchors, shared references, and dependencies.
- `wire_contracts.yaml` — workers touching API calls: read the actual method/path, response, error, and authentication rows for the unit.
- `shared_modules.yaml` — workers whose unit has shared references: filter by `used_by_units`; use each unit's `shared_refs.used_fields` as the field whitelist.
- `cross_unit_state.yaml` — workers handling state across units: filter flows by writer/reader. It is empty because no cross-unit implicit state flow was found.
- `project-structure.md`, `tech-stack.md`, and `data-model.md` — project-wide context and current facts.
- No migration boundary or seams artifact exists because this request is an analysis, not a migration or partial cutover.

### Unit: `dashboard-page`

- External trigger: React Router index route `/`.
- Must read:
  - `units/dashboard-page/behavior.yaml` — loading, error, and patient-count behavior.
  - `units/dashboard-page/bindings.yaml` — route and shared frontend wiring.
  - `units/dashboard-page/unit_decomposition.yaml` — optional split candidates only.
- Relevant global rows:
  - `wire_contracts.yaml`: patient list GET contract.
  - `shared_modules.yaml`: rows whose `used_by_units` includes `dashboard-page`.
  - `cross_unit_state.yaml`: flows touching `dashboard-page` (none identified).
- Before DONE report: artifact paths read, preserved behavior, unresolved contracts, and build/runtime evidence.

### Unit: `patient-registry-page`

- External trigger: React Router route `/patients`.
- Must read:
  - `units/patient-registry-page/behavior.yaml` — role selection, listing, registration, deletion, export, and errors.
  - `units/patient-registry-page/bindings.yaml` — route, form, and shared frontend wiring.
  - `units/patient-registry-page/unit_decomposition.yaml` — optional split candidates only.
- Relevant global rows:
  - `wire_contracts.yaml`: list/create/delete patient contracts.
  - `shared_modules.yaml`: rows whose `used_by_units` includes `patient-registry-page`.
  - `cross_unit_state.yaml`: flows touching `patient-registry-page` (none identified).
- Before DONE report: artifact paths read, preserved behavior, unresolved contracts, and build/runtime evidence.

### Unit: `patient-api`

- External trigger: Spring MVC REST surface `GET/POST /api/v1/patients` and `DELETE /api/v1/patients/{id}`.
- Must read:
  - `units/patient-api/behavior.yaml` — persistence, audit, role, and error behavior.
  - `units/patient-api/bindings.yaml` — Spring MVC, security, database, and runtime configuration.
  - `units/patient-api/unit_decomposition.yaml` — optional split candidates only.
- Relevant global rows:
  - `wire_contracts.yaml`: rows whose `unit` is `patient-api`.
  - `shared_modules.yaml`: rows whose `used_by_units` includes `patient-api` (none identified).
  - `cross_unit_state.yaml`: flows touching `patient-api` (none identified).
- Before DONE report: artifact paths read, preserved behavior, unresolved contracts, and build/runtime evidence.
