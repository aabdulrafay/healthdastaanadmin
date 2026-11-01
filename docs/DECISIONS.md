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
