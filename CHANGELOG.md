> Status: Current | Last updated: 2026-12-26

# Admin changelog

## 2026-12-26

### Fixed

- Separated `/login` password visibility toggle from the password input hit bounds, enlarged the `Need help?` link target (`min-h-hd-target`), and added `docs/qa/UI_AUDIT_RESULTS.md` and `docs/qa/USABILITY_REPORT.md`.

## 2026-12-24

### Fixed

- Named the identity and security pages, linked the password label, distinguished hints from errors and enabled keyboard document review. Dialogs keep their actions accessible on smaller screens.

- Kept the compact switch track inside a larger keyboard and pointer target. Buttons, tabs, switches, checkboxes and selects have a 44 CSS pixel minimum target.

- Focus outlines use the shared 2px width and offset in both themes.

## 2026-12-23

- Updated `/categories` to fetch `/admin/reference/practitioner-categories` (including inactive categories), display `Active` / `Inactive` badges, and allow `super_admin` to toggle category availability with a confirmation dialog and required reason (`PATCH /admin/reference/practitioner-categories/:code/active`).

## 2026-12-22

- Upgraded Alpine packages in `Dockerfile` (`apk update && apk upgrade --no-cache`) to clear container base-image vulnerabilities.
- Updated `vite`, `parse5`, and `semver` via `npm audit fix` to resolve high/critical `npm audit` advisories.

## 2026-12-15

- Disabled `X-Powered-By` response header via `poweredByHeader: false` in `next.config.ts` and added `x-powered-by` header absence assertion in `e2e/cr02-admin.spec.ts`.

## 2026-12-14

- Completed U1 contrast & UX heuristic fixes: fixed dark-mode contrast on active `/feature-flags` category pills (`1.37:1` -> `hd-primary` / `hd-primary-foreground`), resolved 7 `select-name` accessibility violations on `/users`, `/organizations`, `/audit-logs`, and `/identity`, added `role="tablist"`/`role="tab"`/`aria-selected` on `/organizations` and `/verification`, masked emails with `maskEmail` on `/users` & `/audit-logs`, aligned `House`/`UserRound` icons and `start-0` indicator, and fixed `/login` password inline validation, Eye/EyeOff toggle contrast, and eager full-logo loading (`U-20`).
- Defaulted theme preference to OS system (`ThemeMode` `'system'`), bundled local `PlusJakartaSans.ttf` & `NotoNastaliqUrdu-Regular.ttf` fonts (`app/fonts/`), aligned `12px` field radii, `48px` primary buttons, `PageLoader` dark-mode `logo-white.png` swap, and added `.github/workflows/ci.yml` `Run Axe Contrast Checks` (`e2e/u1-contrast-axe.spec.ts` covering 26 light/dark route cases).
- Added 15-minute server-enforced idle session warning modal (`IdleSessionModal`), `useIdleTimeout` hook, cross-tab `BroadcastChannel` sign-out synchronization, `/login?reason=idle` banner, and `X-Background-Request: 1` forwarding on background polls and token refresh.
- Added `/account` for editing own display name (`PATCH /v1/admin/me/name`) and managing active sessions, plus super-admin session revocation (`POST /v1/admin/admins/:id/sessions/revoke`).
- Enforced `personName` rules in Admin creation and mapped legacy unset admin/audit names to `Name not set`.
- Added manual public PMDC register checklist (`POST /v1/admin/practitioners/:id/pmdc-register-check`) gating practitioner approval on `/verification`, `/change-requests` queue and approve/reject workflow, `/categories` capability management (`super_admin` edit only), read-only `/payments` ledger (`super_admin`, `support_admin`, `compliance_admin`), and bilingual `FEATURE_DISABLED` impact preview on `/feature-flags`.
- Synced bilingual English/Urdu error catalogues (`messages/en.json`, `messages/ur.json`), 15-second client request timeouts, `requestId` error references, `U-26` dialog focus trap and safe `Cancel` focus, `U-09` `44px` control targets, `U-24` light/dark focus rings and sidebar contrast, `CI-04` `.dockerignore`, and production CSP/HSTS/console hardening.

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
