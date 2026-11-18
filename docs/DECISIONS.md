# Architectural & Infrastructure Decisions (ADR)

This document records the architectural, design, infrastructure, security, and DevOps decisions made for the HealthDastaan Admin Portal frontend application.

---

## 🔒 Security-First Engineering Manifesto: Security by Design & Default

**Mandate for all contributors and future modifications:**

Every feature, module, API proxy endpoint, UI component, and state transition in the HealthDastaan Admin Portal operates on sensitive Healthcare and Personal Health Records (HL7 FHIR Release 4). Security is not an afterthought or an add-on—it is a non-negotiable architectural baseline.

### Core Security Tenets

1. **Zero Trust & Server-Side Authority**: Client-side guards, UI disabling, and form validations exist solely for user ergonomics. True authorization and security enforcement **must always occur server-side** on the NestJS backend and Next.js Edge proxy.
2. **Anti-Reconnaissance & Minimal Attack Surface**: The system must never disclose its internal topology, database schemas, stack traces, software versions, or whether a specific user account exists in the database.
3. **Fail-Closed by Default**: When an error, network failure, ambiguity, or timeout occurs, the system must immediately fail safe (deny access, revoke tokens, lock the operation) rather than failing open.
4. **Defense in Depth**: Security must be enforced in overlapping layers (browser sandbox, Next.js proxy middleware, application state, network policies, upstream backend guards, and database constraints). A breach or bypass of any single layer must not compromise the system.
5. **Least Privilege**: Users, administrators, API clients, and container processes must run with the absolute minimum privileges required to execute their specific duty.

---

## ADR 001: Next.js Standalone Build for Minimal Docker Footprint

### Status

Accepted

### Context

Next.js applications can be containerized in multiple ways:

1. Copying the entire repository with `node_modules` and running `next start`.
2. Static export (`next export` / `output: 'export'`).
3. Next.js standalone output (`output: 'standalone'`).

The admin application requires server capabilities: Next.js middleware for route protection, runtime HTTP cookie validation, and an internal health probe endpoint (`/api/health`). Static HTML export is therefore unsuitable. However, bundling all development dependencies into a container leads to images exceeding 1.2 GB and slow cold starts.

### Decision

Configure `output: 'standalone'` in `next.config.ts`. Next.js automatically traces required dependencies and outputs a lean `server.js` with only the needed `node_modules` into `.next/standalone`.
To ensure local and container parity, a cross-platform helper `scripts/copy-standalone-assets.mjs` was introduced to copy `.next/static` and `public` into the standalone structure immediately following `next build`.

### Consequences

- **Positive:** Production Docker image size is reduced significantly (~150MB compressed Alpine image). Fast container startup (~300ms).
- **Positive:** Unused dev dependencies (Playwright, Vitest, Prettier, PostCSS) are eliminated from the runtime image.
- **Trade-off:** Standalone server requires `node server.js` rather than `next start`.

---

## ADR 002: Multi-Stage Docker Build with Unprivileged User

### Status

Accepted

### Context

Running containers as the `root` user presents critical security vulnerabilities. Containers running medical administrative dashboards must adhere to strict enterprise security standards and least-privilege principles.

### Decision

Structure `Dockerfile` with four distinct stages:

1. `base`: Minimal `node:20-alpine` with `libc6-compat`.
2. `deps`: Installs production and build dependencies with `npm ci --legacy-peer-deps`.
3. `builder`: Bakes build-time arguments (`NEXT_PUBLIC_API_BASE_URL`), runs `npm run build`, and copies static assets.
4. `runner`: Sets up an unprivileged system user (`nextjs:nodejs`, UID/GID 1001), copies only the standalone artifacts, defines a lightweight `wget` healthcheck, and drops root privileges with `USER nextjs`.

### Consequences

- **Positive:** Zero root privileges at container runtime.
- **Positive:** Docker build cache is maximized; code changes do not re-run dependency downloads.
- **Positive:** Healthcheck is native to Alpine (`wget`) with no external curl dependency required.

---

## ADR 003: Isolated External Docker Network (`healthdastaan-net`)

### Status

Accepted

### Context

HealthDastaan consists of a separate NestJS backend API with database access and an admin frontend. If containers communicate over public host interfaces, latency increases and internal API endpoints are exposed.

### Decision

Attach the admin container to an external Docker bridge network named `healthdastaan-net`.
Server-side calls inside the Docker network use `INTERNAL_API_BASE_URL=http://backend:3000/v1` (with automatic fallback to public SSL endpoints), while browser-side requests route via the same-origin `/api/proxy` gateway.

### Consequences

- **Positive:** Fast internal DNS resolution (`backend:3000`).
- **Positive:** Admin frontend can communicate with backend services even if backend ports are not exposed to the public Internet.
- **Requirement:** Deployment scripts must verify `healthdastaan-net` exists prior to `docker compose up`.

---

## ADR 004: Role-Based Access Control and Route Protection

### Status

Accepted

### Context

The platform defines multiple distinct admin personas:

- `super_admin` (Full platform governance across all modules)
- `verification_admin` (Doctor PMDC verification and hospital/clinic credential reviews)
- `support_admin` (Patient/practitioner account support and session control)
- `compliance_admin` (Regulatory compliance and immutable audit trail review)
- `api_control_admin` (Feature flags and API kill-switches)

Patients and practitioners must never be permitted into administrative routes.

### Decision

Implement defense-in-depth security:

1. **Edge/Proxy Middleware (`middleware.ts`):** Evaluates `hd_admin_token` cookie for all protected admin routes. Missing tokens immediately redirect to `/login`. API routes (`/api/*`), login, and static assets bypass cookie redirects to prevent `405 Method Not Allowed` rejections on API POST calls.
2. **Client-Side Role Guard (`RoleGuard.tsx`):** Protects UI sections based on active admin role capabilities. Unauthorized users are routed to `/access-denied` or presented with a fallback lock screen.
3. **Session Cookie Storage:** Sets `SameSite=Strict`, `path=/` cookies upon successful authentication.

### Consequences

- **Positive:** Unauthenticated requests are blocked before page components render.
- **Positive:** Granular role checking protects clinical modules while preserving super-admin override.

---

## ADR 005: Automated Testing Pyramid (Vitest + Playwright)

### Status

Accepted

### Context

The application needed both fast component/unit test feedback for continuous development and end-to-end smoke verification for deployment validation without requiring real production database mutations.

### Decision

1. **Vitest + React Testing Library:** Unit and component tests for services, error handling, role guards, and login form validation with fast in-memory jsdom execution.
2. **Playwright:** End-to-end smoke tests verifying browser-level rendering, middleware redirects, navigation routes, and health endpoint availability.
3. **Mocks:** Backend requests are mocked in test environments to guarantee deterministic, isolated CI execution.

### Consequences

- **Positive:** Fast unit test execution (< 5 seconds for full suite).
- **Positive:** Full CI smoke test coverage verifying real browser interaction on Chromium.

---

## ADR 006: Comprehensive Defense Against Modern Attack Vectors

### Status

Accepted

### Context

Administrative consoles for clinical mesh infrastructure are high-value targets for malicious actors. Attacks range from automated credential stuffing and session theft to client-side script injection and cross-origin resource exploitation. We must actively defend against the entire OWASP Top 10 and clinical telemetry threat vectors.

### Decision

Enforce explicit technical countermeasures across every layer of the frontend:

1. **Cross-Site Scripting (XSS)**:
   - React's JSX auto-escaping is enforced universally; `dangerouslySetInnerHTML` is strictly prohibited throughout the codebase.
   - User-supplied inputs (names, emails, search queries, audit notes) are treated as untrusted text strings, sanitized, and bounds-checked.
   - Comprehensive HTTP Security Headers configured in both `next.config.ts` and `vercel.json`:
     - `X-Content-Type-Options: nosniff` (prevents MIME-type confusion attacks).
     - `X-XSS-Protection: 1; mode=block` (activates legacy browser XSS filters).
     - `Permissions-Policy: camera=(), microphone=(), geolocation=()` (restricts browser hardware API access).

2. **Cross-Site Request Forgery (CSRF)**:
   - Authentication tokens are sent via `Authorization: Bearer <token>` request headers rather than implicit ambient credentials.
   - Session cookies utilize `SameSite=Strict; Path=/; Secure` attributes, preventing foreign cross-site origins from delivering ambient administrative credentials.
   - All state-mutating actions (status change, admin creation, verification decisions, flag toggles) strictly require explicit HTTP `POST`, `PATCH`, or `DELETE` verbs.

3. **Clickjacking & UI Redressing**:
   - `X-Frame-Options: DENY` is injected on all HTTP responses.
   - Prevents embedding the HealthDastaan administration portal into malicious `<iframe>`, `<frame>`, `<embed>`, or `<object>` contexts on external domains.

4. **Session Hijacking, Replay Attacks & Stolen Token Invalidation**:
   - Access tokens maintain an ultra-short lifespan (15 minutes).
   - Long-lived refresh tokens utilize cryptographic token family rotation. If any revoked or replayed refresh token is detected by the backend, the entire token lineage (`family_id`) is instantly revoked, terminating all concurrent sessions.
   - In [`apiClient.ts`](file:///services/apiClient.ts), an unauthorized (`401`) response triggers automated token rotation; if renewal fails, local storage and cookies are immediately wiped and the user is redirected to `/login?expired=1`.

5. **Insecure Direct Object References (IDOR)**:
   - The frontend never assumes an administrator is authorized to manipulate a record simply because a button is visible.
   - All administrative actions (user blocking, doctor approvals, organization reviews) validate UUIDv4 parameters server-side through backend NestJS guards (`RolesGuard`, `ParseUUIDPipe`).

6. **Information Disclosure & Technical Footprinting**:
   - Upstream network errors caught by the Next.js API proxy (`/api/proxy/[...path]`) return a sanitized generic error envelope (`502 Bad Gateway`) rather than leaking backend internal hostnames, port numbers, or stack traces.
   - Public frontend interfaces never expose database column identifiers, ORM model internals, or environment variables.

### Consequences

- **Positive:** Robust immunity against common automated vulnerability scanners and targeted exploits.
- **Positive:** Complies with healthcare data governance regulations (HIPAA, HL7 FHIR security baselines).
- **Trade-off:** Developers must strictly adhere to the security rules; third-party embedding is disabled by design.

---

## ADR 007: Defense-in-Depth Login Rate Limiting & Brute-Force Throttling

### Status

Accepted

### Context

Administrative credentials (`super_admin`, `verification_admin`) grant access to clinical records, provider credentials, and system kill-switches. Threat actors use automated dictionary attacks, distributed credential stuffing, and high-frequency bot requests to compromise login portals.

### Decision

Implement a multi-tier rate limiting and brute-force mitigation architecture:

1. **Tier 1: Client-Side Adaptive Throttling & Security Lockout**:
   - In [`app/login/page.tsx`](file:///app/login/page.tsx), consecutive failed login attempts are tracked in state.
   - After **5 consecutive failed attempts**, the login form triggers an immediate **60-second security lockout**.
   - During lockout:
     - Input fields and the submit button are completely disabled.
     - An active real-time countdown timer (`Clock` icon) informs the administrator: _"Sign-in is locked for XXs to protect against automated attacks."_
     - Programmatic form submission is aborted early without dispatching network calls.
   - Successful authentication resets the failed attempt counter to zero.

2. **Tier 2: Upstream Edge & Backend Throttler Policies**:
   - The backend enforces rate limits via `@nestjs/throttler` (5 attempts per 15 minutes per IP/identifier).
   - When the backend returns HTTP `429 Too Many Requests`, the client catches this explicitly and activates the cooldown lockout immediately, displaying a clear advisory: _"Too many login attempts. For security reasons, please wait a few minutes before trying again."_

3. **Tier 3: Account-Level Database Lockout**:
   - If an account experiences 5 consecutive bad password attempts, the backend flags `lockedUntil = NOW() + 15 minutes`.
   - Any further attempt during this window returns HTTP `423 Locked` or `403 Forbidden` with a generic lockout signal, preventing credential brute-forcing even if distributed across multiple residential IP proxies.

### Consequences

- **Positive:** Automated brute-force and credential stuffing tools (Hydra, Burp Intruder) are rendered ineffective.
- **Positive:** Protects the backend authentication service from CPU exhaustion due to heavy Bcrypt (12 rounds) hashing computations.
- **Positive:** Clean, professional UI feedback without confusing technical stack traces.

---

## ADR 008: Enumeration-Safe Generic Error Returns & Anti-Reconnaissance

### Status

Accepted

### Context

Verbose error responses represent a major reconnaissance vector. Disclosing whether an email exists (e.g. _"User with email dr.tariq@healthdastaan.com not found"_) vs _"Password incorrect"_ allows attackers to harvest active administrative rosters, launch spear-phishing campaigns, or identify high-value targets.

### Decision

Enforce strict anti-enumeration and generic response policies across authentication and administrative services:

1. **Uniform Authentication Error Contract**:
   - In [`services/authService.ts`](file:///services/authService.ts), all authentication failures (non-existent email, invalid password, inactive status, or missing role permissions) are normalized to an identical, non-differentiating return message:
     ```
     "Invalid administrator email or password."
     ```
   - Standard patient and practitioner accounts attempting to sign in to the admin console receive a standardized access-denied envelope without disclosing internal user flags.

2. **Timing Attack Neutralization**:
   - The backend authentication repository employs constant-time verification logic. Even if an account identifier does not exist, an equivalent password hashing calculation is performed before rejecting, preventing timing analysis side-channel attacks.

3. **Enumeration-Safe Password Reset**:
   - The `POST /v1/auth/forgot-password` endpoint always returns HTTP `200 OK` with an identical message (_"If an account exists with this email or phone, a password reset code has been sent."_), regardless of whether the record exists in the database.

4. **Sanitized Gateway and Service Error Returns**:
   - In [`app/api/proxy/[...path]/route.ts`](file:///app/api/proxy/[...path]/route.ts), failed upstream network requests catch errors and return:
     ```json
     {
       "statusCode": 502,
       "message": "Unable to connect to clinical backend services. Please try again shortly.",
       "error": "Bad Gateway"
     }
     ```
   - Raw internal URLs (`http://backend:3000/v1`), hostnames, database error codes, and microservice topologies are completely omitted from client-visible responses.

### Consequences

- **Positive:** Complete elimination of account enumeration, username harvesting, and reconnaissance vectors.
- **Positive:** Uniform user experience with clear, non-confusing error reporting.
- **Requirement:** Developers debugging in development mode must inspect internal server/Pino logs rather than relying on browser-facing error bodies.

---

## ADR 009: Cryptographic Hygiene & National Identifier Protection

### Status

Accepted

### Context

Under Pakistani and international healthcare data regulations, patient and practitioner national identity numbers (e.g., Pakistan CNIC) and security passwords must never be stored, logged, or transported in plaintext.

### Decision

1. **HMAC-SHA256 Keyed Hashing for National Identifiers**:
   - CNIC numbers (`/^\d{5}-?\d{7}-?\d{1}$/`) are validated and hashed using HMAC-SHA256 with a dedicated server-side secret (`CNIC_HMAC_SECRET`).
   - Stored in `patient_identifiers` with `system = "PK-CNIC"` and `id_type = "cnic_hash"`. Raw CNIC is never persisted in database tables or logs.

2. **Password Complexity & Bcrypt Hashing**:
   - Administrator creation ([`app/admins/page.tsx`](file:///app/admins/page.tsx)) enforces production complexity: minimum 8 characters, at least 1 uppercase letter, 1 lowercase letter, 1 digit, and 1 special symbol.
   - Built-in cryptographically randomized password generator creates compliant temporary passwords (`Admin@2026Xy7!`).
   - Passwords are hashed with Bcrypt (12 salt rounds).

3. **No Secrets in Client Bundles**:
   - `NEXT_PUBLIC_*` variables are strictly limited to public endpoints (`https://api.healthdastaan.com/v1`).
   - No private keys, database connection strings, or service tokens are ever permitted in code or environment variables prefixed with `NEXT_PUBLIC_`.

### Consequences

- **Positive:** Complies with national regulatory requirements (PMDC, PECA) and international healthcare security mandates.
- **Positive:** In the event of a database dump or read-replica compromise, national identity numbers and passwords cannot be reversed or weaponized by threat actors.

---

## ADR 010: Database Security — Parameterization & SQL Injection Elimination

### Status

Accepted

### Context

HealthDastaan manages 42 relational tables spanning longitudinal clinical records, doctor credentials, and audit trails in PostgreSQL 16. Injected SQL statements could lead to catastrophic clinical data exfiltration, tampering of medical histories, or administrative elevation.

### Decision

1. **Prisma ORM Prepared Statements**: All database queries are executed via Prisma's typed query engine, which internally compiles queries into parameterized prepared statements. Raw dynamic SQL string interpolation (`$queryRawUnsafe`) is strictly prohibited across all repositories and services.
2. **Compile-Time Type Safety & DTO Validation**: Client-side queries pass typed parameters (`id: string`, `limit: number`, `status: OrganizationStatus`). Inputs are validated upstream via NestJS ValidationPipe and Zod schemas before reaching database repositories.
3. **Escaping Meta-Characters**: Any search queries (e.g. user search, audit log query) treat input as literal text arguments within parameterized `contains` or `ilike` operators, never as executable SQL clauses.

### Consequences

- **Positive:** Absolute elimination of SQL injection vulnerabilities across all database query pathways.
- **Positive:** Full TypeScript type checking from database column to React UI component.

---

## ADR 011: Cross-Site Scripting (XSS) Prevention & Content Security Policy (CSP)

### Status

Accepted

### Context

The admin portal displays physician PMDC documents, user profile records, and audit log reasons. If untrusted inputs contain executable scripts, an attacker could steal administrator session tokens, hijack clinical review workflows, or redirect sessions.

### Decision

1. **Zero Raw HTML Injection**: React's JSX auto-escaping is enforced throughout. The use of `dangerouslySetInnerHTML` is banned by ESLint rule.
2. **Strict File Format Restrictions**: SVG formats are prohibited in clinical uploads due to their capability to embed `<script>` and `onload` execution handlers.
3. **HTTP Security Headers**: Injected via [`next.config.ts`](file:///next.config.ts):
   - `X-XSS-Protection: 1; mode=block`
   - `X-Content-Type-Options: nosniff`
   - `X-Frame-Options: DENY`
   - `Referrer-Policy: strict-origin-when-cross-origin`
   - `X-DNS-Prefetch-Control: on`
   - `Permissions-Policy: camera=(), microphone=(), geolocation=()`

### Consequences

- **Positive:** Complete defense against reflected, stored, and DOM-based Cross-Site Scripting.
- **Positive:** Browsers refuse to execute rogue scripts even in the event of malformed user inputs.

---

## ADR 012: Cross-Site Request Forgery (CSRF) & SameSite Cookie Enforcement

### Status

Accepted

### Context

An administrator visiting an external malicious website while logged into HealthDastaan could have forged requests dispatched in their browser context to approve fraudulent clinic registrations or toggle system feature flags.

### Decision

1. **Origin & Fetch Metadata Verification**: In [`app/api/proxy/[...path]/route.ts`](file:///app/api/proxy/[...path]/route.ts), all state-mutating requests (`POST`, `PUT`, `PATCH`, `DELETE`) inspect `sec-fetch-site`. Requests originating cross-site (`cross-site`) are rejected immediately with HTTP `403 Forbidden`.
2. **Origin & Host Header Validation**: In mutating requests containing an `Origin` header, the domain must strictly match the current host or an authorized administrative domain (`healthdastaan.com`, `admin.healthdastaan.com`).
3. **Strict Cookie Attributes**: Session cookies (`hd_admin_token`, `hd_admin_refresh`) are set with `SameSite=Strict; Path=/; Secure`. Browsers never append these cookies to third-party cross-site requests.

### Consequences

- **Positive:** Comprehensive immunity against Cross-Site Request Forgery.
- **Positive:** Ambient credentials cannot be exploited by malicious external sites.

---

## ADR 013: Clinical File Upload Security, Magic Byte Inspection & SVG XSS Prohibition

### Status

Accepted

### Context

The verification admin module processes PMDC medical licenses, clinic registration certificates, and diagnostic attachments. Attackers could attempt to upload executable webshells (`.php`, `.exe`, `.sh`), disguised payloads (`invoice.pdf.exe`), or malicious SVG vector graphics containing JavaScript.

### Decision

Implement defense-in-depth file validation via [`lib/fileValidation.ts`](file:///lib/fileValidation.ts):

1. **Strict MIME & Extension Whitelist**: Only `image/jpeg`, `image/png`, `image/webp`, and `application/pdf` are accepted.
2. **Explicit SVG Ban**: All SVG uploads (`image/svg+xml`, `.svg`) are rejected with an explicit security alert to prevent stored script execution.
3. **Magic Byte / Header Signature Inspection**: Before processing, binary file headers are verified against known signatures (JPEG: `0xFF, 0xD8, 0xFF`, PNG: `0x89, 0x50, 0x4E, 0x47`, PDF: `0x25, 0x50, 0x44, 0x46` [`%PDF-`]).
4. **Filename Sanitization**: Directory traversal (`../`), null bytes (`\0`), and double extensions (`.php.png`) are stripped.
5. **Storage Isolation**: Files are stored in private Cloudflare R2 / S3 object buckets with no executable permissions, accessed strictly through expiring presigned URLs.

### Consequences

- **Positive:** Prevents webshell execution, binary camouflage, and stored script injection.
- **Positive:** Files cannot be executed on backend servers or within victim browser contexts.

---

## ADR 014: Server-Side Request Forgery (SSRF) Prevention & Gateway Path Traversal Guards

### Status

Accepted

### Context

The Next.js reverse proxy gateway (`/api/proxy/[...path]`) forwards requests to backend services. If path parameters are untrusted, an attacker could manipulate the proxy to probe internal private infrastructure (e.g. AWS/GCP cloud metadata `169.254.169.254`, internal databases, or local services).

### Decision

1. **Strict Path Segment Whitelist**: In [`app/api/proxy/[...path]/route.ts`](file:///app/api/proxy/[...path]/route.ts), every path segment is validated against `/^[a-zA-Z0-9_\-]+$/`.
2. **Path Traversal & Metadata Blacklist**: Any path containing `..`, `./`, `//`, URL-encoded traversals (`%2e%2e`, `%2f`, `%5c`), or IP literals/cloud metadata addresses (`169.254.169.254`, `metadata.google.internal`, `127.0.0.1`, `0.0.0.0`) is rejected with HTTP `400 Bad Request`.
3. **URL Composition**: Target backend URLs are constructed strictly by appending validated subpaths to predefined environment base URLs (`INTERNAL_API_BASE_URL` or `NEXT_PUBLIC_API_BASE_URL`).

### Consequences

- **Positive:** Prevents reverse proxy abuse, internal port scanning, and cloud instance metadata exfiltration.
- **Positive:** Ensures API routing stays strictly within intended public/internal service boundaries.

---

## ADR 015: Broken Object Level Authorization (BOLA/IDOR) & PostgreSQL Row-Level Security (RLS)

### Status

Accepted

### Context

In multi-tenant hospital/clinic administration, an administrator or user might alter an entity identifier in the URL (e.g. `GET /v1/organizations/{id}`) to access or modify records belonging to a different hospital or patient.

### Decision

1. **Server-Side Authorization Ownership**: The frontend never assumes permissions based on URL IDs alone. The NestJS backend extracts tenant and user context from the signed JWT (`req.user.sub`, `req.user.roles`, `req.user.organizationId`).
2. **PostgreSQL Row-Level Security (RLS)**: Core clinical tables enforce RLS with `NOBYPASSRLS` (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`, `FORCE ROW LEVEL SECURITY`). Tenants cannot read or mutate foreign records even if application-level checks fail.
3. **Frontend Role Guarding**: [`components/auth/RoleGuard.tsx`](file:///components/auth/RoleGuard.tsx) verifies active administrative persona before rendering operational actions.

### Consequences

- **Positive:** Complete elimination of BOLA/IDOR exploits across organization and clinical boundaries.
- **Positive:** Defense-in-depth: database-level RLS prevents data leaks even in the event of an application logic flaw.

---

## ADR 016: Cryptographic Secrets Management, Token Lifecycle & Webhook Verification

### Status

Accepted

### Context

Exposing API keys, keeping tokens insecurely in client storage, leaving source maps exposed in production, or accepting unverified webhooks could expose the system to unauthorized access and secret theft.

### Decision

1. **Zero Secrets in Client Code**: All database URLs, private keys, JWT signing secrets, and API credentials are kept strictly in server-side `.env` files. `NEXT_PUBLIC_*` is restricted exclusively to public API endpoints.
2. **Suppression of Production Source Maps**: In [`next.config.ts`](file:///next.config.ts), `productionBrowserSourceMaps: false` is configured to prevent exposure of source code, variable names, and internal file structure in production bundles.
3. **Tight CORS Policy**: The reverse proxy (`/api/proxy`) removes wildcard `Access-Control-Allow-Origin: *` headers, restricting access exclusively to trusted origins with explicit credentials.
4. **Token Storage Hardening**: Access and refresh tokens set cookies with `SameSite=Strict; Secure`. Memory caching in [`lib/storage.ts`](file:///lib/storage.ts) provides safe session fallbacks without relying on persistent browser storage.
5. **Webhook Signature Verification**: All external webhooks (telecom SMS delivery, payment providers, third-party hospital FHIR feeds) require HMAC-SHA256 signature verification with timestamp anti-replay validation.

### Consequences

- **Positive:** Zero secret leakage in client builds or browser devtools.
- **Positive:** Webhooks cannot be forged or replayed by unauthorized third parties.

---

## ADR 017: Multi-Factor Authentication (MFA) & Step-Up Administrative Authorization

### Status

Accepted

### Context

High-privilege administrator accounts (`super_admin`, `verification_admin`) control critical operations such as PMDC physician license revocations, hospital verifications, and global feature flag kill-switches. A compromised password alone must not allow an attacker to inflict catastrophic damage.

### Decision

1. **Dual-Factor Authentication Support**: Administrative sign-ins require second-factor validation via TOTP (Time-based One-Time Password / RFC 6238) or E.164 SMS OTP.
2. **Step-Up Authorization for Destructive Actions**: High-impact administrative actions (deleting an organization, granting superadmin privileges, purging audit logs, activating global system kill-switches) mandate an explicit step-up confirmation with secondary credential entry or session re-authentication.

### Consequences

- **Positive:** Protects the platform against credential compromise and unauthorized privileged state changes.
- **Positive:** Complies with healthcare administrative compliance standards (PMDC, HIPAA).

---

## ADR 018: Structured Logging Sanitization & PII/Credential Redaction

### Status

Accepted

### Context

Application logs and client diagnostic streams frequently ingest request and response payloads. If unredacted, logs can inadvertently store passwords, access tokens, national identity numbers (CNIC), or phone numbers in plaintext log files.

### Decision

1. **Client-Side Telemetry Sanitizer**: [`lib/sanitizer.ts`](file:///lib/sanitizer.ts) provides automated recursive redaction for log payloads:
   - Passwords and temporary credentials are replaced with `[REDACTED]`.
   - Bearer tokens and JWTs are scrubbed.
   - Pakistani CNIC numbers are masked to `42101-*******-1` via `maskCNIC`.
   - Phone numbers are masked to `+92300*****67` via `maskPhone`.
2. **Zero Sensitive Data in Log Sinks**: Console and diagnostic logs never output unredacted authorization headers or medical records.
3. **Dependency Vulnerability Auditing**: Automated continuous security scanning via `npm audit` ensures that third-party packages remain free of known CVEs.

### Consequences

- **Positive:** Complete prevention of credential leakage and PII exposure in diagnostic logs.
- **Positive:** Full alignment with international and regional healthcare privacy regulations.

---

## ADR 019: Strict API-First Input Schema Alignment & DTO Whitelist Compliance

### Status

Accepted

### Context

The HealthDastaan backend enforces strict NestJS `ValidationPipe` with `whitelist: true` and `forbidNonWhitelisted: true`. Any HTTP request body containing keys that are not explicitly defined and decorated with `class-validator` annotations in backend DTOs (e.g. `CreateAdminDto`, `UpdateAdminDto`) is rejected immediately with HTTP `400 Bad Request` (`property <key> should not exist`).

A common frontend failure mode occurs when UI forms contain fields using divergent naming conventions (e.g. `name` instead of `fullName`, `temporaryPassword` instead of `password`, or UI-only convenience arrays like `privileges`) or placeholder values with formatting violations (e.g. `phoneNumber = "+92 300 0000000"` failing strict E.164 regex checks).

### Decision

Mandate an **API-First Form & Input Engineering Standard** across the entire HealthDastaan Admin Portal:

1. **Pre-Implementation API DTO Verification**:
   - Before creating or modifying any form, modal, or input control in the frontend, developers and agents must inspect the corresponding backend DTO in `healthdastaanbackend/src/modules/*/dto/` or Swagger OpenAPI specification at `/v1/docs`.
   - UI input field names and state models must mirror backend DTO properties directly (`fullName`, `email`, `password`, `roles`, `isSuperAdmin`, `department`, `phone`).

2. **Strict Wire-Format Whitelist Construction**:
   - Service layers ([`services/adminService.ts`](file:///services/adminService.ts), etc.) must explicitly construct HTTP request bodies matching the backend DTO whitelist.
   - Internal UI state, display-only tags, and client-side helper fields must be stripped prior to JSON serialization.
   - Optional parameters (such as `phone`) must only be included if populated with valid, sanitized data conforming to backend constraints (e.g. removing spaces and matching `/^(\+?[1-9]\d{7,14}|03\d{9})$/`). Empty or invalid phone strings must never be transmitted.

3. **Dual-Key Compatibility**:
   - Frontend TypeScript interfaces (e.g. `CreateAdminPayload`, `UpdateAdminPayload`, `AdminAccount`) support both canon backend keys (`fullName`, `password`) and UI aliases (`name`, `temporaryPassword`) to ensure resilient component rendering without leaking invalid keys over the wire.

4. **Automated Wire-Payload Testing**:
   - Every service that executes mutating API calls must maintain unit tests (e.g. [`services/__tests__/adminService.test.ts`](file:///services/__tests__/adminService.test.ts)) asserting that the outgoing JSON payload matches backend DTO contracts and contains zero forbidden non-whitelisted keys.

### Consequences

- **Positive:** Complete elimination of `400 Bad Request: property should not exist` errors caused by `forbidNonWhitelisted: true`.
- **Positive:** New administrator accounts, user mutations, and organization updates succeed deterministically against real backend endpoints.
- **Positive:** Clean contract synchronization between Next.js frontend and NestJS backend repositories.

---

## ADR 020: Apple-Inspired Human-Computer Interaction (HCI) Design System & Brand Identity

### Status

Accepted

### Context

Clinical dashboards and enterprise administrative portals historically suffer from visual density, harsh borders, jarring transitions, and mechanical typography. The HealthDastaan Admin Portal requires high telemetry throughput while maintaining an ergonomic, tactile, and calming user experience for healthcare governors and medical verification officers. Furthermore, default framework iconography (such as Next.js default favicon and logos) leaks generic branding and breaks the enterprise trust model.

### Decision

1. **Brand Identity & Iconography Enforcement**:
   - Replaced all default Next.js and Vercel icons with official HealthDastaan logo assets (`/logo.png`, `app/icon.png`, `app/favicon.ico`, `public/favicon.ico`).
   - Root layout metadata explicitly registers high-resolution PNG brand icons for web, apple-touch, and shortcuts.

2. **Apple-Inspired HCI Polish & Smooth Interaction Design**:
   - **Translucent Frosted Glass**: Integrated multi-layered backdrop blurs (`backdrop-blur-md/xl`) on headers, modals, drawers, and floating panels.
   - **Continuous Curvature (Squircle) Geometries**: Applied `rounded-xl`, `rounded-2xl`, and `rounded-3xl` corners consistent with modern Apple Human Interface Guidelines.
   - **Micro-Interaction Affordances**: Buttons and interactive controls feature subtle spring press-down scaling (`active:scale-[0.98]`), gentle lift on hover (`hover:-translate-y-0.5`), and multi-tier ambient shadows.
   - **Fluid Toggle Animations**: Switches implement fluid spring easing with gradient activation states (`from-[#00A896] to-[#00875A]`) and soft drop-shadowed thumbs.
   - **Focus Rings & Form Micro-Cues**: Form controls feature soft outer luminous glow rings (`focus:ring-4 focus:ring-[#00A896]/15`) and dynamic icon color transitions upon focus.
   - **Calm, High-Clarity Visual Hierarchy**: Preserved diagnostic density while replacing heavy black borders with luminous ambient dividers (`border-slate-200/80`).

### Consequences

- **Positive:** Significantly enhanced user satisfaction, reduced cognitive fatigue during prolonged clinical verification sessions, and modern enterprise polish.
- **Positive:** Seamless tactile feedback matching Apple HIG standards without sacrificing performance or accessibility.
- **Positive:** Complete elimination of default framework branding leaks.

---

## ADR 021: Mandatory Continuous Synchronization of Current State Documentation

### Status

Accepted / Strictly Enforced

### Context

Large-scale healthcare software systems (HL7 FHIR Release 4) require precise alignment across engineering teams, microservices, and client portals. A common source of regression and cognitive overhead is documentation drift—where state documents describe outdated schemas, missing endpoints, or incorrect testing credentials, leading to broken API contracts and validation errors.

### Decision

1. **Mandatory Single Source of Truth**:
   - [`docs/ADMIN_FRONTEND_CURRENT_STATE.md`](file:///docs/ADMIN_FRONTEND_CURRENT_STATE.md) is established as the single, authoritative, living record of the HealthDastaan Admin Portal frontend architecture and runtime state.
   - Any modification to frontend components, pages, routing, proxy middleware, security policies, authentication mechanisms, or DTO payloads **MUST synchronously update `docs/ADMIN_FRONTEND_CURRENT_STATE.md`** within the same commit.

2. **Mandatory Invariants in Current State Documentation**:
   - **Quality Gate Metrics**: Must record exact passing unit test counts (currently 32/32 tests across 9 suites), TypeScript error status (0 errors), linter warnings (0 warnings), and production build status (standalone Turbopack compilation).
   - **Master Testing Credentials**: Must clearly state the authorized testing identity (`superadmintest@healthdastaan.com` / `[REDACTED - Injected via TEST_ADMIN_PASSWORD]`) with zero leaked production database passwords or private API keys.
   - **API Schema & DTO Alignment**: Must document wire format contracts matching backend `ValidationPipe` whitelists (`fullName`, `email`, `password`, `roles`, `isSuperAdmin`, `department`, `phone`).
   - **Security Architecture**: Must document active defense-in-depth protections (SSRF path regex validation, CSRF origin verification, magic byte upload checks, rate-limiting cooldown timers, and PII log redaction).

3. **Pre-Commit Enforcement**:
   - No feature branch, pull request, or agent turn shall be marked complete without verifying that `docs/ADMIN_FRONTEND_CURRENT_STATE.md` reflects the actual working tree state.

### Consequences

- **Positive:** Complete elimination of documentation drift between frontend implementation and backend contracts.
- **Positive:** Developers, security auditors, and AI agents have immediate, deterministic visibility into live portal capabilities and test coverage.
- **Positive:** Prevents regressions when coordinating cross-cutting security features between the Next.js frontend and NestJS backend.

---

## ADR 022: Clinical Vitality Dual-Mode Architecture & Human-Centered Calming System Feedback

### Status

Accepted

### Context

Clinical administrative operators require prolonged cognitive focus when reviewing patient profiles, practitioner qualifications, and security telemetry. The user interface must balance high diagnostic precision with human warmth and calming feedback. Previous loader interfaces exposed engineering-heavy terminology ("HL7 FHIR Handshake", "telemetry verification", "JWT mesh") and mechanical spinning wheels that increased operator anxiety. Furthermore, direct one-click session termination without confirmation led to accidental data loss.

### Decision

1. **Dual-Mode Clinical Vitality Design System**:
   - Standardize CSS design tokens across Light Mode (`#FAFBFD` / `#F7F9FF` oceanic canvas, `#FFFFFF` containers, fine `rgba(11, 60, 120, 0.08)` borders) and Dark Mode (`#0B131E` base canvas, `#111C2A` containers, `#162436` elevated modules, `#1E3046` structural outlines, and cyan/emerald glowing telemetry accents).
   - Standardize typography on Plus Jakarta Sans with geometric headline weights and generous body line-heights.
   - Enforce an 8px rhythmic grid and continuous curvature squircles (`rounded-xl` controls, `rounded-2xl` cards, `rounded-[28px]` overlays).

2. **Empathetic, Zero-Jargon System Loaders**:
   - Eliminate all robotic technical jargon from user-facing loading screens.
   - Replace mechanical spinners with an organic breathing emblem glow (`animate-gentle-breathe`) and an Apple-inspired hardware-accelerated 60fps shimmer track (`animate-shimmer-slide`).
   - Use warm, reassuring microcopy: "Setting Up Your Workspace" and "Please hold on a moment while we load your dashboard and preferences."

3. **Confirmed Administrative Logout Protocol**:
   - Mandate an explicit confirmation modal dialog ([`ConfirmDialog`](file:///components/ui/ConfirmDialog.tsx)) for all session termination touchpoints (sidebar footer and clearance barrier).

4. **Timestamped Multi-Session Invalidation & Re-Login Synchronization**:
   - Replace static revocation ID sets with epoch timestamp mappings (`{ [userId]: timestamp }`).
   - Automatically reconcile local revocation flags with live server database token counts whenever `user.lastLoginAt` updates or `activeSessionsCount > 0`.

### Consequences

- **Positive:** Drastically reduced operator anxiety and cognitive friction through welcoming, human-centered UI feedback.
- **Positive:** Full dual-mode token compliance across Light and Dark theme palettes.
- **Positive:** Complete defense against accidental logout disconnections.
- **Positive:** Real-time data consistency between PostgreSQL refresh tokens and administrative session telemetry.
