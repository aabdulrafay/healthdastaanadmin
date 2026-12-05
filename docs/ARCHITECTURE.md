> Status: Current | Last updated: 2026-12-05

# Admin architecture

Next.js 16, React 19, TypeScript and Tailwind CSS 4 support the platform administration portal. `app` owns pages and handlers, `components` owns layout and feature UI, `hooks` owns auth and theme state, `services` owns API calls and DTO normalization, `types` defines wire and UI models, and `lib` holds policy/configuration.

## Routes

Backend paths are relative to `/v1`. Global auth and guarded pages use `GET /auth/me`.

| Route | Purpose | Backend calls |
| --- | --- | --- |
| `/login` | Administrator sign-in | `POST /auth/login` |
| `/access-denied` | Explain insufficient workspace access | None |
| `/` | Dashboard with permitted lists and recent activity | `GET /admin/users`, `GET /admin/practitioners`, `GET /admin/organizations`, `GET /admin/audit-logs`, `GET /admin/feature-flags` in one parallel batch. Backend role checks apply to each call. Dedicated metrics are Planned (not implemented). |
| `/users` | User directory, status changes and session revocation | `GET /admin/users`, `PATCH /admin/users/:id/status`, `POST /admin/users/:id/revoke-tokens`. The service also defines `GET /admin/users/:id`. |
| `/verification` | Review practitioner applications, inspect credentials, approve or reject | `GET /admin/practitioners`, `GET /admin/practitioners/:id`, `GET /admin/practitioners/:id/credentials/:credentialId`, `POST /admin/practitioners/:id/approve` or `/reject` |
| `/organizations` | List and review organizations and update status | `GET /admin/organizations`, `GET /admin/organizations/:id`, `PATCH /admin/organizations/:id/status` |
| `/identity` | Resolve duplicate identity review tasks, detect duplicates, merge or undo merges, move clinical records | `GET /identity/review-tasks`, `GET /identity/review-tasks/:id`, `POST /identity/review-tasks/:id/resolve`, `POST /identity/detect-duplicates`, `POST /identity/merge`, `POST /identity/merge/:id/undo`, `GET /identity/patients/:id/merge-history`, `GET /identity/patients/:id/records`, `POST /identity/move-record` |
| `/feature-flags` | View and toggle backend flags | `GET /admin/feature-flags`, `PATCH /admin/feature-flags/:key` |
| `/audit-logs` | Search and inspect audit events | `GET /admin/audit-logs` |
| `/admins` | Create, modify or deactivate administrators | `GET/POST /admin/admins`, `PATCH/DELETE /admin/admins/:id` |
| `/api/health` | Next.js liveness handler | None |
| `/api/proxy/[...path]` | Same-origin BFF | See [method and path allowlist](../lib/bff-allowlist.ts). Includes auth, administrators, users, flags, audit, verification, organizations and identity. |

## Session and authorization

The BFF handles login, logout, refresh and profile under `/api/proxy/auth/*`. It sets `hd_admin_token` and `hd_admin_refresh` as HttpOnly, Secure, SameSite=Strict and forwards bearer auth server-side. It checks mutation origins and returns no-store auth responses. Middleware validates live session state through backend `/auth/me`. The API client shares a refresh operation across concurrent 401s and retries requests once. The backend owns authorization.

[Client route configuration](../lib/constants.ts) lists all pages for `super_admin`, verification/organizations/users/identity for `verification_admin`, users/identity for `support_admin`, audit/identity for `compliance_admin`, and feature flags for `api_control_admin`, in addition to the dashboard for each role. These describe client navigation. Administrative MFA is Planned (not implemented).

React auth context holds the user and role. Feature components own filters, pagination, forms and pending/error feedback. Services normalize response envelopes and API errors. The root layout uses English, with English/Urdu localization and RTL Planned (not implemented).

Vitest covers client services, auth and components. Playwright covers login, BFF and identity flows. Run commands from the [readme](../README.md).
