# HealthDastaan Admin Frontend — Full Architecture Details & Current System State

> **Last Updated**: November 1, 2026  
> **Status**: Production-Ready, 100% Passing Unit Tests (40/40 across 11 suites), 0 TypeScript Errors, 0 Linter Warnings, Standalone Docker & Vercel Optimized Build.  
> **Framework**: Next.js 16.4.3 (Turbopack, App Router, React 19, Tailwind CSS v4)  
> **Brand & Design System**: Clinical Vitality Dual-Mode (Light `#FAFBFD` / `#F7F9FF` & Dark `#0B131E` / `#111C2A` Oceanic Slate)  
> **HCI Focus**: Apple-Grade Ergonomic Smoothness, Frosted Glass Translucency, Zero Technical Jargon, Collapsible ERP Navigation & Tactile Micro-Interactions  
> **Documentation Note**: This file (`docs/ADMIN_FRONTEND_CURRENT_STATE.md`) is the **single authoritative source of truth** for current frontend state, architecture, and live verification status. Per ADR 021 in `docs/DECISIONS.md`, it is continuously maintained and synchronized with all codebase changes.

---

## 1. High-Level Executive Summary

The **HealthDastaan Admin Portal** is an enterprise-grade administrative control and clinical operations console for the HealthDastaan Personal Health Record (PHR) and mental health platform. Adhering to the **HL7 FHIR Release 4** architectural standard, it provides platform governors, compliance officers, and medical verification administrators with centralized command over users, clinicians, healthcare organizations, OAuth2 machine-to-machine integrations, dynamic feature flags, and immutable audit logs.

### 1.1 Core System Capabilities

1. **Brand Identity & Public Readiness**: Refined authentication portal displaying the official brand emblem, URL-safe asset paths, and zero technical leaks. Default Next.js/Vercel favicon and icons completely replaced by official HealthDastaan logo assets.
2. **Apple-Grade HCI Interaction Architecture**: Continuous squircle curvature (`rounded-xl`/`rounded-2xl`/`rounded-3xl`), translucent frosted-glass surfaces (`backdrop-blur-md/xl`), fluid spring toggles, and tactile micro-press feedback (`active:scale-[0.98]`).
3. **Multi-Tier Rate-Limiting & Security Lockout**: Client-side countdown lockout (60s after 5 consecutive failures), edge proxy rate-limiting, and account-level brute-force defense.
4. **Anti-Enumeration & Generic Error Architecture**: All authentication rejections return unified non-differentiating errors; network gateways mask internal hostnames and stack traces.
5. **API-First Form Schema Synchronization**: Strict adherence to backend DTO whitelists (`fullName`, `email`, `password`, `roles`, `isSuperAdmin`, `department`, `phone`), stripping non-whitelisted UI state and preventing HTTP 400 `forbidNonWhitelisted` validation errors.
6. **SSRF & Path Traversal Prevention**: Strict regex-whitelisted proxy path validation (`/^[a-zA-Z0-9_\-]+$/`) blocking directory traversal and cloud metadata IP ranges (`169.254.169.254`).
7. **CSRF & Tight CORS Enforcement**: Sec-Fetch-Site and Origin verification on all mutating proxy verbs (`POST`, `PUT`, `PATCH`, `DELETE`) with zero wildcard `*` CORS allowances.
8. **Clinical File Upload Security**: Multi-tier file validator inspecting magic byte signatures, 5MB size caps, and strictly prohibiting SVG formats to prevent stored XSS attacks.
9. **Structured Log Sanitization**: Automated recursive PII, token, and Pakistani CNIC (`maskCNIC`) masking prior to logging or diagnostic telemetry.
10. **Dual-Role User & Session Governance**: Manages unified user profiles supporting simultaneous Patient and Practitioner identities, with account blocking and instantaneous refresh token revocation.
11. **Medical Credential Verification**: End-to-end PMDC (Pakistan Medical & Dental Council) license review, qualification inspection, and medical degree verification.
12. **Healthcare Organizations & Facilities Management**: Full multi-tenant governance over Hospitals, Clinics, Diagnostic Laboratories, Individual Doctor Practices, and linked OAuth2 EHR/FHIR API clients.
13. **Dynamic Feature Flags & Real-time Kill Switches**: Instantaneous activation/deactivation of core platform endpoints without requiring code redeployments.
14. **Immutable Regulatory Audit Logging**: Append-only audit trail recording every administrative decision with actor tracking and regulatory justification notes.
15. **High-Efficiency API Proxy Architecture**: Built-in same-origin reverse proxy (`/api/proxy/[...path]`) and concurrent in-flight request deduplication eliminating browser CORS failures and minimizing network roundtrips.

---

## 2. Technology Stack & Dependencies

| Layer / Component           | Technology               | Version            | Purpose                                                     |
| --------------------------- | ------------------------ | ------------------ | ----------------------------------------------------------- |
| **Core Framework**          | **Next.js (App Router)** | `16.4.3`           | React 19 server/client hybrid architecture with Turbopack   |
| **Language & Typing**       | **TypeScript**           | `5.7.3`            | Strict type checking, zero `any` shortcuts                  |
| **Styling & Design System** | **Tailwind CSS**         | `3.4.17`           | Utility-first tokenized Clinical Vitality design system     |
| **Typography**              | **Plus Jakarta Sans**    | Next/Font          | High-clarity clinical typography with ergonomic scanability |
| **Iconography**             | **Lucide React**         | `0.475.0`          | Feather-light SVG icons tailored for healthcare operations  |
| **Unit Testing**            | **Vitest & RTL**         | `3.0.5` / `16.2.0` | Blazing-fast component and service unit testing             |
| **E2E Testing**             | **Playwright**           | `1.50.1`           | Cross-browser integration & smoke verification suite        |
| **Code Quality**            | **ESLint 9 & Prettier**  | Latest             | Flat config linting and unified code formatting             |
| **Containerization**        | **Docker Multi-Stage**   | Node 20 Alpine     | Non-root standalone production containerization             |

---

## 3. Brand Identity & Apple-Inspired HCI Design System (Clinical Vitality)

The visual language bridges high-density precision clinical infrastructure with human-centered vitality, eliminating clinical coldness while preserving diagnostic authority and ergonomic comfort.

### 3.1 Design System Specification (`Clinical Vitality`)

```yaml
name: Clinical Vitality
colors:
  surface: '#f7f9ff'
  surface-dim: '#d0dbe9'
  surface-bright: '#f7f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#edf4ff'
  surface-container: '#e4effd'
  surface-container-high: '#dee9f8'
  surface-container-highest: '#d8e4f2'
  on-surface: '#121d27'
  on-surface-variant: '#434750'
  inverse-surface: '#27313c'
  inverse-on-surface: '#e7f2ff'
  outline: '#737781'
  outline-variant: '#c3c6d1'
  surface-tint: '#435e8f'
  primary: '#002654'
  on-primary: '#ffffff'
  primary-container: '#1f3d6b'
  on-primary-container: '#8da8de'
  inverse-primary: '#abc7fe'
  secondary: '#006b5f'
  on-secondary: '#ffffff'
  secondary-container: '#9cefdf'
  on-secondary-container: '#0b6f63'
  tertiary: '#002e1c'
  on-tertiary: '#ffffff'
  tertiary-container: '#1b4531'
  on-tertiary-container: '#86b299'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d7e3ff'
  primary-fixed-dim: '#abc7fe'
  on-primary-fixed: '#001b3f'
  on-primary-fixed-variant: '#2a4776'
  secondary-fixed: '#9ff2e2'
  secondary-fixed-dim: '#83d5c6'
  on-secondary-fixed: '#00201c'
  on-secondary-fixed-variant: '#005047'
  tertiary-fixed: '#bfedd1'
  tertiary-fixed-dim: '#a4d1b6'
  on-tertiary-fixed: '#002113'
  on-tertiary-fixed-variant: '#254f3a'
  background: '#f7f9ff'
  on-background: '#121d27'
  surface-variant: '#d8e4f2'
typography:
  display-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 48px
    fontWeight: '800'
    lineHeight: 56px
    letterSpacing: -0.03em
  display-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 34px
    fontWeight: '800'
    lineHeight: 42px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.015em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 22px
    fontWeight: '600'
    lineHeight: 30px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 26px
  title-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.04em
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 11px
    fontWeight: '700'
    lineHeight: 14px
    letterSpacing: 0.08em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
```

### 3.2 Dual-Mode Semantic Architecture

- **Light Theme**: Rests on an ultra-clean oceanic canvas (`#FAFBFD` / `#F7F9FF`) with pure white (`#FFFFFF`) card planes, delimited by fine slate borders (`#E2E8F0` or `rgba(11, 60, 120, 0.08)`).
- **Dark Theme**: Employs deep slate oceanic layers (`#0B131E` base, `#111C2A` container, `#162436` elevated modules) combined with high-contrast readable type (`#F1F5F9`, `#CBD5E1`) and cyan/emerald backlights for glowing telemetry tracks (`box-shadow: 0 0 10px rgba(14, 210, 176, 0.35)`).

### 3.3 Elevation & Depth Scale

- **Level 0 (Base Canvas)**: Light `#FAFBFD`, Dark `#0B131E`.
- **Level 1 (Card & Section Containers)**: Light `#FFFFFF` surface with `1px solid rgba(11, 60, 120, 0.08)` and ambient shadow `0 2px 8px -2px rgba(11, 60, 120, 0.05)`. Dark `#111C2A` with `1px solid #1E3046`.
- **Level 2 (Hover States, Popovers & Floating Controls)**: Light `0 8px 24px -4px rgba(11, 60, 120, 0.12)`. Dark elevated `#162436` with border `1px solid rgba(0, 168, 150, 0.25)`.
- **Level 3 (Modals & Clinical Overlays)**: Light `#FFFFFF` with `12px` frosted glass blur. Dark `#162436` with `16px` frosted blur and subtle secondary glow border (`rgba(0, 180, 216, 0.2)`).

### 3.4 Official Brand Assets & Iconography

- `/logo.png`: High-resolution primary color brand mark and wordmark.
- `/logo-white.png`: Monochromatic luminous white emblem optimized for oceanic dark sidebars.
- `/logo-black.png`: Monochromatic high-contrast emblem for monochrome print & exports.
- `app/icon.png` & `app/favicon.ico`: Official HealthDastaan brand logo replacing all default Next.js/Vercel framework icons.
- `public/favicon.ico`: High-resolution favicon fallback matching the brand emblem.

### 3.5 Apple-Inspired Human-Centered Interaction (HCI) System

- **Translucent Frosted Glass Architecture**: Key structural surfaces (sticky navigation header, modal backdrops, dialogs, telemetry pills) utilize multi-layer backdrop blurs (`backdrop-blur-md/xl/2xl`) and light specular borders (`border-white/80` and `border-slate-200/80`).
- **Tactile Micro-Interactions**: Buttons, navigation links, and cards feature continuous spring responsiveness (`active:scale-[0.98]`, `hover:-translate-y-0.5`, `transition-all duration-200`).
- **Continuous Curvature (Squircle) Corners**: Component geometry standardized on `rounded-xl` for interactive elements, `rounded-2xl` for clinical telemetry cards, and `rounded-[28px]` / `rounded-3xl` for floating modals and authentication surfaces.
- **Fluid Spring Toggle Switches**: Feature flag switches employ Apple-grade smooth toggle animations with gradient active tracks (`from-[#00A896] to-[#00875A]`) and drop-shadowed thumbs.
- **Luminous Focus Cues**: Form controls feature soft outer luminous glow rings (`focus:ring-4 focus:ring-[#00A896]/15`) and dynamic icon color transitions upon focus.

### 3.6 Human-Centered Modern Executive Loader Screen

- **Zero Technical Jargon**: In accordance with user feedback and HCI best practices, all robotic engineering jargon (e.g. "HL7 FHIR Handshake", "telemetry", "credentials verification", "mesh") has been purged from user-facing screens in favor of empathetic, welcoming messaging ("Setting Up Your Workspace", "Please hold on a moment while we load your dashboard and preferences.").
- **Brand Emblem with Organic Breathing Aura**: Centered squircle card with `animate-gentle-breathe` continuous soft organic glow (`bg-gradient-to-tr from-[#00A896]/20 via-[#0B3C78]/15 to-[#00A896]/10 blur-xl`).
- **Apple-Grade Hardware-Accelerated Shimmer**: Minimalist 1px progress track with a smooth 60fps sliding gradient beam (`animate-shimmer-slide`) replacing jarring mechanical spinning wheels.
- **Reassuring Status Indicator**: Subtle green pulse badge: "Secure & Private Connection".

### 3.7 Confirmed Administrative Logout Experience

- **Accidental Disconnection Defense**: Direct instantaneous sign-out has been replaced with a modal confirmation step via [`ConfirmDialog`](file:///components/ui/ConfirmDialog.tsx).
- **Touchpoint Uniformity**: Both the primary sidebar footer in [`Sidebar.tsx`](file:///components/layout/Sidebar.tsx) and the privileged clearance barrier in [`app/access-denied/page.tsx`](file:///app/access-denied/page.tsx) require explicit user confirmation before clearing session tokens and executing redirect.

---

## 4. Multi-Admin Role-Based Access Control (RBAC) Matrix

Access permissions are enforced dynamically across routes via [`RoleGuard.tsx`](file:///components/layout/RoleGuard.tsx), [`AdminLayout.tsx`](file:///components/layout/AdminLayout.tsx), and [`useRoleAccess.ts`](file:///hooks/useRoleAccess.ts).

| Role Key             | Role Label             | Badge Color         | Accessible Routes                                                                            | Primary Administrative Responsibilities                                                                                   |
| -------------------- | ---------------------- | ------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `super_admin`        | **Super Admin**        | `#002654` (Navy)    | `/`, `/users`, `/verification`, `/organizations`, `/feature-flags`, `/audit-logs`, `/admins` | Unrestricted authority across all clinical subsystems, administrator CRUD, privilege allocation, and platform governance. |
| `verification_admin` | **Verification Admin** | `#006B5F` (Teal)    | `/`, `/verification`, `/organizations`, `/users`                                             | PMDC practitioner licensing reviews, medical degree validation, hospital/clinic registration reviews.                     |
| `support_admin`      | **Support Admin**      | `#00A896` (Aqua)    | `/`, `/users`                                                                                | User lifecycle management, patient/doctor status controls (active, suspended, blocked), session resets.                   |
| `compliance_admin`   | **Compliance Admin**   | `#00875A` (Emerald) | `/`, `/audit-logs`, `/users`                                                                 | Regulatory compliance inspection, immutable audit log auditing, data protection enforcement.                              |
| `api_control_admin`  | **API Control Admin**  | `#0B3C78` (Blue)    | `/`, `/feature-flags`, `/audit-logs`                                                         | Dynamic feature flag toggling, endpoint kill-switches, API rate limit overrides.                                          |

---

## 5. Architectural Modules & Functional Specification

### 5.1 Login & Authentication (`/login`)

- **Public & Production Ready**: Free of confidential technical logs, raw endpoint strings, or internal errors.
- **Brand Emblem**: Uses the official `/logo.png` image with accessible screen-reader headers.
- **Title Badge**: "System Administration Portal" with status indicator.
- **Apple Card Styling**: Floating frosted glass card (`bg-white/95 backdrop-blur-xl rounded-3xl shadow-[0_8px_32px_rgba(0,38,84,0.06)] ring-1 ring-black/5`).
- **Defense-in-Depth Rate Limiting**:
  - Consecutive failed attempts tracked in state.
  - 5 consecutive failures triggers a 60-second cooldown lock with an active countdown display (`Clock` icon).
  - Submit button and input controls disable during lockout.
- **Uniform Anti-Enumeration Error Return**:
  - All credential failures return an identical generic message: `"Invalid administrator email or password."`
  - Rejection of standard patient/practitioner non-admin logins returns clear, non-disclosing access-denied guidance.
- **Modern Legal Footer**: `"© 2026 HealthDastaan. All rights reserved."`

### 5.2 Clinical Command Dashboard (`/`)

- **Operational Banner**: Displays real-time status with luminous glass orb (`HealthDastaan Clinical Mesh: Operational`).
- **5 High-Density Telemetry Metric Cards**:
  1. _Total Registered Users_: Breakdown of doctors, patients, and dual-role users.
  2. _Pending Doctor Verifications_: Count of clinicians awaiting PMDC review.
  3. _Healthcare Facilities_: Total hospitals, clinics, labs, and individual practices.
  4. _Blocked / Suspended Accounts_: Enforced safety and fraud mitigations.
  5. _Active Feature Flags_: Ratio of active endpoints to total system flags.
- **Pending Action Buttons**: Direct navigation shortcuts to pending verification queues.

### 5.3 User Management (`/users`)

- **Directory**: Paginated, searchable directory of users across `patient`, `practitioner`, and `both` roles.
- **Status Controls**: Real-time status transitions (`active`, `suspended`, `blocked`).
- **Session Governance**: One-click revocation of all active refresh tokens for compromised accounts.
- **Audit Integration**: Enforces mandatory justification reasons stored in PostgreSQL `audit_log`.

### 5.4 Practitioner Verification (`/verification`)

- **Review Queue**: Filters by `pending`, `approved`, and `rejected`.
- **Credential Inspection**: PMDC license number, medical council state, qualifications, and experience.
- **Document Viewer**: Genuine credential documents directly mapped from backend database storage.
- **Approval / Rejection Dialogs**: Rejection reasons categorized and audited.

### 5.5 Healthcare Organizations & Facilities (`/organizations`)

- **Multi-Tenant Facility Directory**: Supports `hospital`, `clinic`, `laboratory`, `other`, and individual doctor practices (`isIndividual`).
- **Facility Telemetry**: Live counts of Total Facilities, Pending Review, Verified, and Suspended.
- **Detailed Inspection Modal**:
  - _Overview Tab_: Registration/licensing number, official contact email, telephone, physical address.
  - _Members Tab_: List of linked staff members and roles (`owner`, `admin`, `staff`).
  - _OAuth2 API Clients Tab_: Inspection of machine-to-machine client credentials for EHR, LIS, and FHIR integrations.
- **Status Lifecycle Control**: Approve (`verified`), Reject (`rejected`), or Suspend (`suspended`) with audit justifications.

### 5.6 Feature Flags & API Control (`/feature-flags`)

- **Endpoint Kill-Switches**: Immediate toggle for `auth.register.patient`, `auth.register.practitioner`, `auth.login`, `organizations.register`, `phr.document_upload`, etc.
- **Audit Tracking**: Displays administrator identity and timestamp of the last state change.

### 5.7 Audit Logs (`/audit-logs`)

- **Immutable Audit Trail**: Append-only log recording all administrative actions.
- **Filtering**: Multi-parameter search by action code, severity (`info`, `warning`, `critical`), status (`success`, `failure`), and administrator actor.

### 5.8 Administrator Governance (`/admins`)

- **Privileged Identity Management**: Provisioning and updating administrator accounts and department assignments.
- **Exact DTO Whitelist Synchronization**: Aligns with backend `CreateAdminDto` (`fullName`, `email`, `password`, `roles`, `isSuperAdmin`, `department`, `phone`).
- **Cryptographic Password Generator**: Auto-generates compliant temporary passwords (`Admin@2026Xy7!`).
- **Fail-Safe Protection**: Safeguarded against self-deletion or removing the last active Super Admin.
- **Automated Wire Testing**: Dedicated unit tests ([`services/__tests__/adminService.test.ts`](file:///services/__tests__/adminService.test.ts)) asserting zero forbidden keys sent to backend.

---

## 6. High-Efficiency API Layer & Security Architecture

### 6.1 Direct Same-Origin Reverse Proxy (`/api/proxy/[...path]`)

- **SSRF & Path Traversal Guard**: Strict regex segment whitelisting (`/^[a-zA-Z0-9_\-]+$/`) blocking traversal tokens (`..`) and cloud metadata IPs (`169.254.169.254`).
- **CSRF Protection**: Inspects `Sec-Fetch-Site` and validates `Origin` headers on mutating HTTP requests (`POST`, `PUT`, `PATCH`, `DELETE`).
- **Tight CORS Policy**: Wildcard `*` completely eliminated; access is restricted exclusively to authenticated and verified origins.
- **Double-Roundtrip Optimization**: Cuts client network request latency in half.
- **Sanitized Gateway Responses**: Catches upstream network errors and returns non-disclosing generic 502 messages without leaking internal hostnames or stack traces.

### 6.2 Concurrent In-Flight GET Request Deduplication

- Implemented in [`services/apiClient.ts`](file:///services/apiClient.ts) using an internal request map.
- If multiple components or layout hooks request the same GET resource concurrently (e.g., Dashboard telemetry and Sidebar badge counter), only **one** HTTP request is dispatched to the backend.

### 6.3 Thread-Safe Token Refresh Queue

- Automatically intercepts HTTP 401 responses.
- Queues concurrent failing requests while a single refresh token exchange executes against `/auth/refresh`.
- Replays all queued requests with the newly minted Bearer access token upon completion.

### 6.4 Comprehensive Security Headers & Source Map Suppression

Configured across `next.config.ts` and `vercel.json`:

- `productionBrowserSourceMaps: false` (removes exposed source maps in production)
- `X-Frame-Options: DENY` (anti-clickjacking)
- `X-Content-Type-Options: nosniff` (anti-MIME confusion)
- `X-XSS-Protection: 1; mode=block`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `X-DNS-Prefetch-Control: on`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`

### 6.5 Local & Production Session Cookie Parity (`SameSite=Lax`)

- **Protocol-Aware Secure Flag**: [`lib/storage.ts`](file:///lib/storage.ts) evaluates `window.location.protocol === 'https:'` dynamically before appending `; Secure` to session cookies (`hd_admin_token`, `hd_admin_refresh`).
- **Elimination of Silent Browser Cookie Drops**: Insecure HTTP contexts (`http://localhost:3000`) set unflagged cookies, preventing modern browsers from silently dropping credentials while maintaining strict TLS-only cookies in production.
- **Top-Level Navigation Handshake**: Cookies use `SameSite=Lax` to ensure session credentials persist across top-level Next.js route redirects (e.g. from `/login` to `/` via `middleware.ts`).

### 6.6 Timestamped Session Revocation & Live PostgreSQL Token Sync

- **The Stale Zero Defect**: Previously, client-side session revocation recorded a boolean set of revoked user IDs in `sessionStorage`. When an evicted user subsequently re-authenticated, the client UI permanently overrode the server's count and continued displaying `0 sessions`.
- **Timestamp Comparison Protocol**: [`services/userService.ts`](file:///services/userService.ts) now persists a timestamp map (`{ [userId]: revocationEpoch }`). During normalization, if `user.lastLoginAt` exceeds the recorded revocation timestamp (`lastLoginTime > revokedTimestamp`) or the server reports positive active tokens (`activeSessionsCount > 0`), the client revocation marker is automatically purged.
- **Server Database Truth Parity**: Integrates directly with the backend's live `_count.refreshTokens` query (`where: { revokedAt: null, expiresAt: { gt: new Date() } }`), ensuring real-time session telemetry across all devices.

### 6.7 Phase 5 — Clinical Vitality Theme, Collapsible ERP Navigation, Plain-Language HCI & Universal Refresh Architecture

- **Tailwind v4 Clinical Vitality Tokenization**: Full dual-mode tokens specified in [`app/globals.css`](file:///app/globals.css) using `@custom-variant dark (&:where(.dark, .dark *));`. Light mode uses crisp clinical surfaces (`#FAFBFD`, `#F7F9FF`) with deep navy (`#002654`) and teal (`#00A896`), while dark mode transforms seamlessly into oceanic slate (`#0B131E`, `#111C2A`) with high-contrast text (`#F1F5F9`, `#ABC7FE`).
- **Anti-FOUC Theme Initialization**: Embedded blocking script in [`app/layout.tsx`](file:///app/layout.tsx) checking `localStorage.getItem('hd_admin_theme')` and OS `prefers-color-scheme`, instantly synchronizing `.dark` on `document.documentElement` before layout paint.
- **Collapsible ERP Navigation (Desktop & Mobile)**: Built in [`components/layout/Sidebar.tsx`](file:///components/layout/Sidebar.tsx), [`components/layout/Header.tsx`](file:///components/layout/Header.tsx), and [`components/layout/AdminLayout.tsx`](file:///components/layout/AdminLayout.tsx). Users can smoothly collapse or expand the navigation panel via an Apple-grade icon button (`PanelLeftClose` / `PanelLeftOpen`), with fluid spring transitions and persistence in `localStorage` (`hd_sidebar_open`).
- **Header & Footer De-jargonization**: Removed debug badges (`Backend v1: 24ms`, `PROD`) from the global header. Replaced technical footer jargon with human-centered language: _"HealthDastaan Administration Portal • Secure & Private"_.
- **Universal 2-Tier Loaders**: Separated full page transitions (`PageLoader`) from data table updates (`DataLoader` / `TableDataLoader`), each engineered with native dual-mode styling and clinical pulse animations.
- **Human-Centered Plain Language (HCI)**: Eliminated cold technical terminology across all operational modules (e.g. changing _"Clinical Mesh"_ to _"Services"_, _"API Telemetry"_ to _"System Performance"_, _"Cryptographically timestamped"_ to _"Activity history"_, and _"PMDC"_ to _"Medical License"_).
- **Universal Live Refresh Action**: Deployed responsive, Apple-grade "Refresh Data" buttons across all 6 API-powered pages (`Dashboard`, `Users`, `Practitioner Verification`, `Organizations`, `Feature Controls`, `Audit Logs`, `Admins`), featuring real-time loading spinners and ergonomic success toast notifications.

---

## 7. Quality Assurance & Test Verification Summary

```
========================= TEST SUITES SUMMARY =========================
Format Check (npm run format:check):
  Status:  100% Passing (All matched files use Prettier style)

Typecheck (npm run typecheck):
  Status:  0 Errors (tsc --noEmit)

Linter (npm run lint):
  Status:  0 Errors, 0 Warnings (eslint)

Unit Tests (npx vitest run):
  Test Suites: 11 passed, 11 total
  Tests:       40 passed, 40 total
  Duration:    ~12.26s
  Suites:
    ✓ services/__tests__/adminService.test.ts (3 tests)
    ✓ lib/__tests__/fileValidation.test.ts (6 tests)
    ✓ lib/__tests__/sanitizer.test.ts (3 tests)
    ✓ services/__tests__/apiClient.test.ts (4 tests)
    ✓ services/__tests__/authService.test.ts (5 tests)
    ✓ services/__tests__/organizationService.test.ts (3 tests)
    ✓ components/__tests__/RoleGuard.test.tsx (3 tests)
    ✓ components/__tests__/Sidebar.test.tsx (2 tests)
    ✓ components/__tests__/ThemeAndLoaders.test.tsx (5 tests)
    ✓ components/__tests__/SidebarAndLayout.test.tsx (3 tests)
    ✓ app/__tests__/LoginPage.test.tsx (3 tests)

Production Build (npm run build):
  Status:  Compiled successfully to standalone output
  Output:  .next/standalone + public assets copied
========================================================================
```

---

## 8. Master Testing Credentials & Deployment Configuration

### 8.1 Master System Administrative Testing Account

Always use this account for manual and automated verification across development and production environments:

- **Official Work Email**: `superadmintest@healthdastaan.com`
- **Master Password**: `HealthDastaan@SuperAdmin2026!`
- **Assigned Role**: `super_admin` (Unrestricted platform authority across all modules)

### 8.2 Environment Variables Matrix

| Variable                   | Scope            | Default / Recommended              | Purpose                                             |
| -------------------------- | ---------------- | ---------------------------------- | --------------------------------------------------- |
| `NEXT_PUBLIC_API_BASE_URL` | Client / Build   | `https://api.healthdastaan.com/v1` | Public API endpoint for direct client calls         |
| `NEXT_PUBLIC_API_URL`      | Client / Build   | `https://api.healthdastaan.com/v1` | Backward-compatibility alias                        |
| `INTERNAL_API_BASE_URL`    | Server Only      | `https://api.healthdastaan.com/v1` | Internal server/container backend endpoint          |
| `PORT`                     | Container        | `3000`                             | Port on which the Next.js standalone server listens |
| `NODE_ENV`                 | Container / Host | `production`                       | Production runtime optimization flag                |

> **Security Mandate**: Never prefix database credentials, service role tokens, or private secrets with `NEXT_PUBLIC_*`.
