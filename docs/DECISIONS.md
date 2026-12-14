> Status: Current | Last updated: 2026-12-14

# Admin decisions

| Decision          | Current disposition                                                                      |
| ----------------- | ---------------------------------------------------------------------------------------- |
| ADR 004, 012, 016 | Browser-managed session transport is Superseded by BFF HttpOnly SameSite=Strict cookies. |
| ADR 017           | Admin MFA is accepted, implementation pending (S2-01).                                   |

The portal keeps admin role navigation separate from backend authorization, sends explicitly shaped mutation payloads, retrieves practitioner credentials through the authenticated BFF, and presents identity merge and undo as explicit administrative actions. See [architecture](ARCHITECTURE.md).

## 2026-12-13: Human-only commit authorship

Commits are authored by the human developers listed in `.githooks/allowed-identities.txt`. Coding tools do not commit, push or add co-author trailers on their own. Local hooks and the Commit Policy workflow enforce this for new commits only; existing history is left as it is. Hook setup and details: [Git authorship governance](GIT_GOVERNANCE.md).

## 2026-12-14: Security hardening instead of DevTools blocking (CR-02)

Context: Administrators handle sensitive workflows and clinical records, motivating browser-layer hardening without degrading accessibility or maintainability.

Decision: Configure strict response headers (`Content-Security-Policy` with self-hosted/API origins and `frame-ancestors 'none'`, `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`), `Cache-Control: no-store` on authenticated portal responses and proxy handlers, `HttpOnly; Secure; SameSite=Strict` BFF session cookies, `productionBrowserSourceMaps: false`, and production `compiler.removeConsole: true`. Do not block context menus, `F12`, or DevTools inspection shortcuts, which cannot enforce security against client inspection and impede keyboard accessibility.

## 2026-12-14: CR-02 defect and client traceability status

- Resolved in `healthdastaanadmin`: `U-26` (focus trap, Cancel initial focus on destructive confirmations, and opener restoration in `Modal` and `ConfirmDialog`), `U-24` (light/dark sidebar contrast, visible 2px focus outlines on controls and dialogs), `U-09` (minimum `44px` control targets across header, navigation, inputs, and action buttons), `U-17` (bilingual `error-codes.json` mapping, `requestId` error references, and no raw exception text or patient IDs in error/move copy), and `CI-04` (`env/` added to `.dockerignore`).
- Client rows implemented and verified with synthetic unit/Playwright runs: 15-minute idle sign-out & warning (`CR-02-04`), admin fullName validation & `'Name not set'` (`CR-02-05` / `B1`), manual PMDC register checklist (`CR-02-10`), change request review (`/change-requests`, `CR-02-13`), practitioner category capability editing for `super_admin` (`/categories`, `CR-02-10`), read-only payments view (`/payments`, `CR-02-07`), and `FEATURE_DISABLED` impact preview (`/feature-flags`, `CR-02-06`). Backend repository `DEFECTS.md` / `REQUIREMENTS_TRACEABILITY_MATRIX.md` require a separate backend PR if central rows are updated there.
