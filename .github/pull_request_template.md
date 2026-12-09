## Summary

Write a 2–4 line summary of the change and its purpose.

## Changes

- List the changes.
- List affected `UC-xx` or `UC-Mx-yy` IDs, or explain why none apply.

## Tests run with results

| Command or check | Result and evidence |
| ---------------- | ------------------- |
|                  |                     |

## Docs updated

Check each applicable item and mark the rest N/A with a reason.

- [ ] Endpoint added, changed, or removed — `docs/03-api/openapi.json` (`npm run openapi:export`), `docs/03-api/API_CATALOGUE.md`, and `docs/03-api/guides/<area>.md`. Update the affected client’s route and BFF documentation in `docs/ARCHITECTURE.md`.
- [ ] Error code added or changed — `docs/03-api/ERROR_CATALOGUE.md`, `docs/03-api/error-codes.json`, and affected client message files (web `messages/en.json` and `messages/ur.json`, admin error messages, mobile `lib/core/l10n/arb/app_*.arb`).
- [ ] Database schema, migration, or RLS change — `docs/04-data/DATA_DICTIONARY.md` and `docs/02-architecture/DATABASE.md`. Update `docs/02-architecture/DIAGRAMS.md` if the core ERD changes.
- [ ] Business rule, role gate, or flow added or changed — `docs/01-requirements/USE_CASES.md` or `docs/01-requirements/AUTH_FLOWS.md`, as applicable.
- [ ] Security control changed — `docs/02-architecture/SECURITY.md` and affected client `docs/ARCHITECTURE.md`. Update mobile `docs/SECURITY_DECISIONS.md` for mobile security changes.
- [ ] Client screen, route, navigation, or BFF changed — Affected client `docs/ARCHITECTURE.md`. Update deployment docs and `.env.example` when environment variables change.
- [ ] UI token or shared component changed — `docs/02-architecture/DESIGN_SYSTEM.md`, `docs/02-architecture/design-tokens.json`, and affected client `docs/DESIGN_IMPLEMENTATION.md`. Update `docs/01-requirements/UX_STANDARDS.md` when UX patterns change.
- [ ] Architecture decision made or superseded — Relevant `DECISIONS.md` (`docs/07-decisions/DECISIONS.md` in backend, `docs/DECISIONS.md` in clients), plus mobile `docs/SECURITY_DECISIONS.md` for security decisions.
- [ ] Defect found or fixed — `docs/05-quality/DEFECTS.md`.
- [ ] Tests or verification gates run — `docs/05-quality/REQUIREMENTS_TRACEABILITY_MATRIX.md` and `docs/05-quality/reports/TEST_REPORT_<YYYY-MM-DD>.md`.
- [ ] Deployment, Docker, CI, or environment configuration changed — Relevant `DEPLOYMENT.md`. Update backend `docs/06-operations/ENVIRONMENTS.md` or `RUNBOOK.md`, or client `docs/LOCAL_DEVELOPMENT.md`, as applicable.
- [ ] Every merged prompt or PR — Each changed repo’s `CHANGELOG.md`.
- [ ] Every task — Refresh `Last updated` on touched docs and refresh `docs/README.md` and its index dates in each changed repo.

## Screenshots

Attach screenshots for UI changes, including affected states and themes. Otherwise write N/A.

- [ ] UI uses shared components, design tokens, and message files. Colours, font sizes, and user-facing strings follow the design system.
