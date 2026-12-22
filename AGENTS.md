<!-- PASTE AS: healthdastaanadmin/AGENTS.md (repo root, replace whole file) -->

# HealthDastaan Engineering Rules

## Project

- HealthDastaan: patient-owned Personal Health Record + consent + appointments; later mental health and governed AI (AMTRA). Riphah FYP. Synthetic data only.
- Repos: healthdastaanbackend (NestJS 10 + Prisma 6 + PostgreSQL/Neon, api.healthdastaan.com), healthdastaanweb (Next.js, healthdastaan.com: /doctor and /org), healthdastaanadmin (Next.js, admin.healthdastaan.com), healthdastaanmobileapp (Flutter: patient + doctor).
- HAPI FHIR runs at fhir.healthdastaan.com and is reachable ONLY by the backend.
- All shared documents live in healthdastaanbackend/docs/contracts/:
  - Requirements (full functional scope): UNIFIED_SRS_v6.md, M1-M10_TEAM_REVIEW.md
  - Priority workflows: USE_CASES.md
  - Contract and audit (created in P1 and kept up to date): API_CATALOGUE.md, DATA_DICTIONARY.md, MISMATCH_REPORT.md, REQUIREMENTS_TRACEABILITY_MATRIX.md, BASELINE_TEST_REPORT.md, openapi.json
- If code and contract disagree, STOP and report.

## Zero trust (non-negotiable)

1. Identity (userId, patientId, practitionerId, organizationId, role) comes ONLY from the verified token on the backend. Never trust IDs, roles, prices, statuses or timestamps sent by a client.
2. Every protected endpoint uses JwtAuthGuard + RolesGuard with real UserRole values, plus an ownership or consent check in the service. Deny by default.
3. Protected requests check the CURRENT account status, practitioner approval and organization membership. Do not rely only on token claims, which may be stale.
4. Every clinical read by anyone other than the patient goes through ConsentService (data type + purpose + access type + expiry) and is written to audit_log, both granted and denied.
5. Database RLS context is set per transaction for every query. If the context is missing, access is DENIED (fail-closed). The application database role must not have BYPASSRLS.
6. Browsers never store tokens in localStorage, sessionStorage or JavaScript-readable cookies. Web and admin use a server-side BFF with HttpOnly, Secure, SameSite cookies. Mobile uses flutter_secure_storage.
7. Clients only display data and collect input. Validation, calculations (BMI, fees), timelines, eligibility and status changes happen on the backend. Client validation exists only for user experience.
8. Never log or return CNIC, passwords, tokens, OTPs, secrets or full health data in errors.

## Architecture

- Backend is a modular monolith: Controller → Service → Repository. Modules talk only through services. DTOs use class-validator. One response envelope and one error format. All routes under /v1. Every endpoint is documented in Swagger with request and response DTOs.
- No endpoint, field or table that is not in the contract. To add one, update the contract in the same PR first.
- Before removing or changing an endpoint, check every client that uses it and follow the API versioning policy (NFR-12).
- Clinical data is stored FHIR-ready: code_system + code + display, UCUM unit code, status, source organization, recorder, fhir_id. Extra internal fields are allowed; FHIR mappers decide what is shared.

## Use cases and requirements

- The UNIFIED_SRS_v6.md and M1-M10_TEAM_REVIEW.md documents are mandatory requirements and functional verification references.
- USE_CASES.md contains priority stabilization workflows only and does not replace the complete functional specifications.
- Verify all currently implemented functionality against these documents. Report conflicting requirements and unresolved business decisions for team approval. Do not implement future modules or unapproved requirements.
- Do not silently change a business rule. Preserve working functionality.
- Each "Main flow" step needs a passing test; each "Must reject" line needs a negative test.
- Keep REQUIREMENTS_TRACEABILITY_MATRIX.md up to date:
  Requirement ID | Use Case ID | Scenario ID | Repository | Commit | Code reference | Implementation status | Test ID | Expected | Actual | Test status | Evidence | Defect | Priority
  Implementation status (from reading code): COMPLETE / PARTIAL / INCORRECT / MISSING / BLOCKED / DEFERRED.
  Test status (ONLY from a test that actually ran): PASS / FAIL / BLOCKED / NOT RUN / NOT APPLICABLE.
  Reading code is never a PASS.
- Tests use isolated services only: test database branch, test HAPI, test storage bucket, synthetic data. Never production.

## Documentation (existing .md files)

- Order of trust when documents disagree:
  1. docs/contracts/UNIFIED_SRS_v6.md, docs/contracts/M1-M10_TEAM_REVIEW.md and the team decisions at the top of docs/contracts/MISMATCH_REPORT.md
  2. The other files in healthdastaanbackend/docs/contracts/ (USE_CASES.md, API_CATALOGUE.md, DATA_DICTIONARY.md, openapi.json, REQUIREMENTS_TRACEABILITY_MATRIX.md)
  3. Everything else in docs/, README.md and other .md files: reference only, may be outdated.
- If an older document conflicts with 1 or 2, follow 1 or 2 and report the conflict. Never change code to match an outdated document.
- docs/DOCS_INVENTORY.md (backend) lists every .md file in all four repos with its status: KEEP, UPDATE, MERGE or ARCHIVE, and its new path in the standard docs structure. Follow it.
- Never delete a document or remove content. Outdated, duplicate and scratch documents move to docs/archive/ with a first line: "ARCHIVED <date> – outdated, do not use. Replaced by: <file>".
- When your change affects a KEEP or UPDATE document (for example the current-state file or DECISIONS.md), update it in the same PR.

## Documentation

- The shared hub is `healthdastaanbackend/docs/README.md`. Shared paths below are relative to `healthdastaanbackend` and supersede the former `docs/contracts/` location guidance above. Find the historical inventory in `docs/archive/DOCS_INVENTORY.md` and the migration map in `docs/DOCS_RESTRUCTURE_PLAN.md`. Keep the requirements and team decision precedence above using the current paths.
- Requirements and standards live under `docs/01-requirements/` (`UNIFIED_SRS_v6.md`, `M1-M10_TEAM_REVIEW.md`, `USE_CASES.md`, `AUTH_FLOWS.md`, and `UX_STANDARDS.md`). The design system uses `docs/02-architecture/DESIGN_SYSTEM.md` and `docs/02-architecture/design-tokens.json`. The API error standard uses `docs/03-api/ERROR_CATALOGUE.md` and `docs/03-api/error-codes.json`. Check the hub for the status of planned standards.
- The API contract is `docs/03-api/openapi.json`. Team decisions and defects are in `docs/05-quality/DEFECTS.md`, and traceability is in `docs/05-quality/REQUIREMENTS_TRACEABILITY_MATRIX.md`.
- A task is complete only after every applicable document in the update matrix is updated in the same branch. Apply the matrix across affected repositories.

| Change                                                       | Update in the same branch                                                                                                                                                                                        |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoint added, changed, or removed                          | `docs/03-api/openapi.json` (`npm run openapi:export`), `docs/03-api/API_CATALOGUE.md`, and `docs/03-api/guides/<area>.md`. Update the affected client’s route and BFF documentation in `docs/ARCHITECTURE.md`.   |
| Error code added or changed                                  | `docs/03-api/ERROR_CATALOGUE.md`, `docs/03-api/error-codes.json`, and affected client message files (web `messages/en.json` and `messages/ur.json`, admin error messages, mobile `lib/core/l10n/arb/app_*.arb`). |
| Database schema, migration, or RLS change                    | `docs/04-data/DATA_DICTIONARY.md` and `docs/02-architecture/DATABASE.md`. Update `docs/02-architecture/DIAGRAMS.md` if the core ERD changes.                                                                     |
| Business rule, role gate, or flow added or changed           | `docs/01-requirements/USE_CASES.md` or `docs/01-requirements/AUTH_FLOWS.md`, as applicable.                                                                                                                      |
| Security control changed                                     | `docs/02-architecture/SECURITY.md` and affected client `docs/ARCHITECTURE.md`. Update mobile `docs/SECURITY_DECISIONS.md` for mobile security changes.                                                           |
| Client screen, route, navigation, or BFF changed             | Affected client `docs/ARCHITECTURE.md`. Update deployment docs and `.env.example` when environment variables change.                                                                                             |
| UI token or shared component changed                         | `docs/02-architecture/DESIGN_SYSTEM.md`, `docs/02-architecture/design-tokens.json`, and affected client `docs/DESIGN_IMPLEMENTATION.md`. Update `docs/01-requirements/UX_STANDARDS.md` when UX patterns change.  |
| Architecture decision made or superseded                     | Relevant `DECISIONS.md` (`docs/07-decisions/DECISIONS.md` in backend, `docs/DECISIONS.md` in clients), plus mobile `docs/SECURITY_DECISIONS.md` for security decisions.                                          |
| Defect found or fixed                                        | `docs/05-quality/DEFECTS.md`.                                                                                                                                                                                    |
| Tests or verification gates run                              | `docs/05-quality/REQUIREMENTS_TRACEABILITY_MATRIX.md` and `docs/05-quality/reports/TEST_REPORT_<YYYY-MM-DD>.md`.                                                                                                 |
| Deployment, Docker, CI, or environment configuration changed | Relevant `DEPLOYMENT.md`. Update backend `docs/06-operations/ENVIRONMENTS.md` or `RUNBOOK.md`, or client `docs/LOCAL_DEVELOPMENT.md`, as applicable.                                                             |
| Every merged prompt or PR                                    | Each changed repo’s `CHANGELOG.md`.                                                                                                                                                                              |
| Every task                                                   | Refresh `Last updated` on touched docs and refresh `docs/README.md` and its index dates in each changed repo.                                                                                                    |

- All client UI uses design tokens and shared components. Define colours and font sizes in the design token source. Put user-facing strings in the client message files. Do not hard-code these values in application UI.

## Quality

- Small, focused changes. No unrelated refactors. Never delete or weaken tests to make them pass.
- Every change has unit tests plus at least one negative test (wrong role, another patient's ID, missing consent).
- Re-run the tests of every workflow a change touches (regression).
- Run lint, type-check, tests and build before finishing, and report the real results.
- UI: loading, empty, error and success states; no mock data or invented default values in release code; English and Urdu (RTL). Preserve the existing design system.
- PR descriptions list the use case IDs (UC-xx and UC-Mx-yy) they touch and the test results.
- Update docs when behaviour changes. If anything is unclear or conflicts with these rules, STOP and ask.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Refinement phase rules (9–18 Dec 2026)

- Commit messages are one short, plain, natural sentence in the imperative, like a person wrote it: “Add admin idle logout” or “Fix country field cutting off on small screens”. Use no emoji, long AI-style bodies, or “This commit…”. Add a short body only when the reason is not obvious. Never rewrite existing history. Keep commits small.
- **Authorship:** Write commits, PR titles, and PR descriptions as the developer's own work, in plain, natural English, accurately representing the work.
  - Never add AI or tool attribution anywhere in git or GitHub: no `Co-authored-by` lines for AI tools, no “Generated with/by” lines, no tool names, emoji badges, or links to AI tools in commit messages, PR titles, PR descriptions, issue comments, review comments, or branch names.
  - Do not mention AI tools or agents in code comments, documentation, `CHANGELOG.md` entries, or test names, except where a mandatory academic disclosure requires it. This Authorship policy is the explicit documentation exception for naming this restriction.
  - Commit using the git identity already configured in the repository (`git config user.name` and `git config user.email`). Never change the git identity.
  - Before every commit, show the exact commit message. After committing, verify it with `git log -1 --format=%B`; amend only if it has not been pushed. Never rewrite pushed history.
  - Use this PR description format: Summary (2–4 lines), Changes (bullets), Tests run with results, Docs updated, and Screenshots for UI changes.
  - Prepare changes, run the checks and suggest a commit message. Commit, push, merge, tag or open a pull request only when the developer asks for that action in the current session; approval for one action is not approval for the next.
  - Never commit as another person. If a tool insists on adding its own attribution, stop and tell the developer instead of working around it.
  - Never bypass the hooks in `.githooks/` or the Commit Policy workflow: no `--no-verify`, no change to `core.hooksPath`, and no edit to `.githooks/allowed-identities.txt` unless the developer asks. Any history rewrite or branch deletion needs the developer's approval first; force push and `git reset --hard` stay forbidden.
  - Enforcement is described in [docs/GIT_GOVERNANCE.md](docs/GIT_GOVERNANCE.md). That page, `.githooks/` and the shared assistant settings files are part of the documentation exception, because they must name the tools they restrict.
- Work only on the team branches rafay, rafaynaeem and hassanzahid. Do not create new branches. Each prompt states which one.
- Before starting: fetch, pull the branch, merge origin/development into it; stop and ask on conflicts.
- Finish: PR from the team branch into development. Never push to main (only the release step merges development into main, with my approval). Never force push.
- Two people never work in the same repo on the same branch at the same time.
- Ask me before: commit, push, any migration, any change to a workflow file, deleting or renaming anything, and whenever a requirement is unclear.
- Never run `prisma migrate reset`, `prisma db push`, `git push --force`, or `git reset --hard`; never delete files. Migrations are additive, run first on the Neon development branch, and include a recovery note.
- Use synthetic data only. Never put secrets, tokens, or OTP codes in code, logs (except the approved console-OTP test mode), API responses, or the browser.
- The server decides; clients only display (zero trust). Enforce every rule in the backend, not only by hiding or checking it in a client. Client-side validation mirrors the published backend rules for a better experience only.
- Use Pakistan context: `Asia/Karachi` time, PKR amounts, Pakistani phone and CNIC formats, and English and Urdu (RTL).
- Every user-facing message comes from the error catalogue in English and Urdu.
- Text and controls meet WCAG AA contrast in light and dark themes.
- Follow the Ready-for-build check and the documentation update matrix before finishing.
- Final reports are in plain English and state what changed, the files changed, tests run with real results, and anything not done.

## Ready-for-build check

1. List the workflows in `.github/workflows`. For each workflow, run the same steps locally with the same commands, Node or Flutter version, and environment variables, using test values only. Examples: backend-ci → lint, tsc, unit tests, e2e tests, OpenAPI export check, build; docker-build → docker build; docs-links → offline link check; dependency-audit → npm audit at the workflow's level; secret-scan → gitleaks on the changes; commit-policy → `sh .githooks/check-commits.sh HEAD --not origin/<base branch> origin/main`.
2. Check steps that cannot run locally (CodeQL, container scan, deploy) on GitHub after push.
3. Fix every failure in code, tests or docs. Never weaken a check to make it pass (no skipped tests, no lowered audit level, no deleted steps) unless I approve it with a reason written in `DECISIONS.md`.
4. If a change adds an environment variable, test command, generated file, folder, or anything else a workflow must know about, ask me before updating the workflow.
5. After I approve the push, check the GitHub runs for the branch and PR with `gh run list --branch <BRANCH>` and `gh pr checks`. Read the logs of failing jobs, fix the failures, and repeat until every required check is green.
6. Report a table with these columns: workflow | ran locally (yes/no) | result | GitHub result | fix made.

A task is not done until this check is green.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
