> Status: Current | Last updated: 2026-12-13

# Admin changelog

## 2026-12-13

- Added Git hooks in `.githooks/`, hook setup scripts and the Commit Policy workflow, which reject automatic tool attribution, tool co-author trailers and unknown identities in new commits.
- Turned off automatic commit attribution in the shared editor and assistant settings, and pointed the assistant instruction files to `AGENTS.md`.

## 2026-12-09

- Recorded the Authorship guidance and standardized pull request template.

## 2026-12-08

- Added refinement-phase rules to `AGENTS.md` and a `CLAUDE.md` pointer; updated the documentation index.
- Added shared spacing and wrapping to the sign-in MFA action buttons.

## 2026-12-07

- Rendered backend safeguard metadata and recorded disablement attribution in Feature Flags (DEF-MED-15). Protected switches are read-only.

## 2026-12-06

- Added the Admin MFA password, enrolment, challenge and recovery-code workflows, including authenticated recovery-code rotation.
- Switched Dashboard totals to backend pagination metadata and aligned Identity navigation with the review queue guard.
- Added light and dark theme tokens, shared status and form treatments, and English backend error mapping.
- Added synthetic browser coverage and an opt-in isolated live MFA sign-in. Live verification requires test credentials.

## 2026-12-05

- `9652f75` Added the secure BFF proxy, fixed practitioner verification and admin filters, and formatted the code.
- `aff74e3` Merged main into development.
- Reorganized client documentation and archived the previous state report.

- Added documentation update rules, a pull request checklist, and offline Markdown link CI. Reconciled the historical documentation with current guidance.

- Verified the documentation branch deployment checks and aligned CI with the documented test isolation and build configuration.
