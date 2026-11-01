# HealthDastaan Backend — Architectural Decisions & Security Implementation Roadmap (ADR)

> **Document Type**: Architecture Decision Record (ADR) & Security Implementation Guide  
> **Target System**: HealthDastaan Modular Monolith Backend (NestJS 10.4.15, Prisma ORM 6.3.0, PostgreSQL 16 on Neon, FastAPI AI Microservice)  
> **Standard Compliance**: HL7 FHIR Release 4, OWASP Top 10 (API & Web), PMDC Regulatory Standards, Pakistani National Privacy (PECA 2016)  
> **Master Admin Testing Account**: `superadmin@healthdastaan.com` / `HealthDastaan@SuperAdmin2026!`

---

## 🔒 Security-First Engineering Manifesto

Every endpoint, database query, data transfer object (DTO), background worker, and third-party integration in the HealthDastaan backend operates on sensitive Healthcare and Personal Health Records (PHR). Security is an uncompromising baseline:

1. **Zero Client Trust**: All authorization, parameter validation, role verification, and business invariants must be executed server-side. Client-side checks are purely ergonomic.
2. **Fail-Closed by Default**: When an error, rate limit violation, ambiguity, or timeout occurs, the system must immediately deny access and abort the transaction.
3. **Anti-Reconnaissance & Minimal Attack Surface**: The backend must never leak stack traces, database driver errors, server versions, internal IP topologies, or account existence.
4. **Defense in Depth**: Security must be enforced in overlapping layers (reverse proxy / API gateway, NestJS global pipes/interceptors/guards, Casl resource policies, Prisma parameterized queries, and PostgreSQL Row-Level Security).
5. **Least Privilege**: Application database users, background microservices, container processes, and administrative roles must operate with the minimum viable permissions.

---

## Index of Architectural Decisions

- [ADR-BE-001: Strict DTO Whitelisting & Input Sanitization](#adr-be-001-strict-dto-whitelisting--input-sanitization)
- [ADR-BE-002: Multi-Tenant Healthcare Organizations & Facilities Governance](#adr-be-002-multi-tenant-healthcare-organizations--facilities-governance)
- [ADR-BE-003: Multi-Tier Rate Limiting & Account Lockout Defense](#adr-be-003-multi-tier-rate-limiting--account-lockout-defense)
- [ADR-BE-004: Anti-Enumeration & Standardized Generic Error Responses](#adr-be-004-anti-enumeration--standardized-generic-error-responses)
- [ADR-BE-005: Broken Object-Level Authorization (BOLA / IDOR) Prevention](#adr-be-005-broken-object-level-authorization-bola--idor-prevention)
- [ADR-BE-006: Cryptographic Security, Password Hashing & National Identity Protection](#adr-be-006-cryptographic-security-password-hashing--national-identity-protection)
- [ADR-BE-007: Clinical File Upload Validation & Stored XSS Prevention](#adr-be-007-clinical-file-upload-validation--stored-xss-prevention)
- [ADR-BE-008: Server-Side Request Forgery (SSRF) Defense on Outbound Calls](#adr-be-008-server-side-request-forgery-ssrf-defense-on-outbound-calls)
- [ADR-BE-009: SQL Injection Prevention & PostgreSQL Row-Level Security (RLS)](#adr-be-009-sql-injection-prevention--postgresql-row-level-security-rls)
- [ADR-BE-010: CSRF Protection & Strict CORS Boundaries](#adr-be-010-csrf-protection--strict-cors-boundaries)
- [ADR-BE-011: Webhook Cryptographic Signature Verification](#adr-be-011-webhook-cryptographic-signature-verification)
- [ADR-BE-012: Structured Logging Sanitization & PII/PHI Redaction](#adr-be-012-structured-logging-sanitization--piiphi-redaction)
- [ADR-BE-013: Immutable Regulatory Audit Trail & Non-Repudiation](#adr-be-013-immutable-regulatory-audit-trail--non-repudiation)
- [ADR-BE-014: Continuous Vulnerability Scanning & Supply Chain Hardening](#adr-be-014-continuous-vulnerability-scanning--supply-chain-hardening)
- [ADR-BE-015: Instantaneous Access Token Invalidation via `tokenVersion` & Session Inspection API](#adr-be-015-instantaneous-access-token-invalidation-via-tokenversion--session-inspection-api)

---

## ADR-BE-001: Strict DTO Whitelisting & Input Sanitization

### Status

Accepted / Required

### Context

The backend uses NestJS `ValidationPipe` with `whitelist: true` and `forbidNonWhitelisted: true`. When client forms transmit properties that are not explicitly decorated with `class-validator` annotations in backend DTOs (e.g. `CreateAdminDto`), NestJS throws `400 Bad Request: property <key> should not exist`. Conversely, missing validation on optional fields allows malformed input (such as invalid phone numbers or overlong strings) into the database.

### Decision

1. **Global Validation Pipe Configuration** (`main.ts`):
   ```typescript
   app.useGlobalPipes(
     new ValidationPipe({
       whitelist: true,
       forbidNonWhitelisted: true,
       transform: true,
       transformOptions: { enableImplicitConversion: false },
       stopAtFirstError: false,
     })
   );
   ```
2. **Admin Provisioning DTO (`CreateAdminDto`) Canon Contract**:
   ```typescript
   import {
     IsString,
     IsEmail,
     IsNotEmpty,
     MinLength,
     MaxLength,
     IsArray,
     IsEnum,
     IsBoolean,
     IsOptional,
     Matches,
   } from 'class-validator';
   import { Transform } from 'class-transformer';

   export enum AdminRole {
     SUPER_ADMIN = 'super_admin',
     VERIFICATION_ADMIN = 'verification_admin',
     SUPPORT_ADMIN = 'support_admin',
     COMPLIANCE_ADMIN = 'compliance_admin',
     API_CONTROL_ADMIN = 'api_control_admin',
   }

   export class CreateAdminDto {
     @IsString()
     @IsNotEmpty()
     @MinLength(2)
     @MaxLength(100)
     @Transform(({ value }) => value?.trim())
     fullName: string;

     @IsEmail()
     @IsNotEmpty()
     @Transform(({ value }) => value?.toLowerCase().trim())
     email: string;

     @IsString()
     @IsNotEmpty()
     @MinLength(8)
     @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/, {
       message: 'Password must be 8+ chars with uppercase, lowercase, number, and symbol',
     })
     password: string;

     @IsArray()
     @IsEnum(AdminRole, { each: true })
     roles: AdminRole[];

     @IsBoolean()
     @IsOptional()
     isSuperAdmin?: boolean;

     @IsString()
     @IsOptional()
     @MaxLength(100)
     department?: string;

     @IsString()
     @IsOptional()
     @Matches(/^(\+?[1-9]\d{7,14}|03\d{9})$/, {
       message:
         'Phone number must be a valid E.164 or Pakistani local format (e.g. +923001234567 or 03001234567)',
     })
     phone?: string;
   }
   ```
3. **Payload Normalization Interceptor**:
   - Strip null, empty string `""`, or undefined optional fields before validation to avoid regex validation errors on blank inputs.

---

## ADR-BE-002: Multi-Tenant Healthcare Organizations & Facilities Governance

### Status

Accepted / Required

### Context

HealthDastaan supports multi-tenant healthcare facilities: Hospitals, Clinics, Diagnostic Laboratories, and Individual Doctor Practices. Each organization links doctors, clinical staff, and machine-to-machine OAuth2 clients for FHIR/EHR interoperability. A suspended or unverified facility must not be permitted to issue prescriptions, access patient encounters, or generate lab reports.

### Decision

1. **Organization Model & Verification States**:
   - Organization statuses: `pending`, `verified`, `suspended`, `rejected`.
   - Facility types: `hospital`, `clinic`, `laboratory`, `individual_practice`, `other`.
2. **Administrative Organization Endpoints**:
   - `GET /v1/admin/organizations`: Paginated search with filters (`status`, `type`, `search`).
   - `GET /v1/admin/organizations/:id`: Complete facility dossier, licensing certificates, practitioner roster, and OAuth2 API client credentials.
   - `PATCH /v1/admin/organizations/:id/status`: Mutation endpoint requiring:
     ```typescript
     export class UpdateOrganizationStatusDto {
       @IsEnum(['verified', 'suspended', 'rejected', 'pending'])
       status: OrganizationStatus;

       @IsString()
       @IsNotEmpty()
       @MinLength(5)
       reason: string;
     }
     ```
3. **Cascade Token Revocation & Kill-Switch on Suspension**:
   - Setting an organization to `suspended` or `rejected` must automatically:
     - Invalidate all active OAuth2 client credentials and bearer tokens issued to that organization's EHR/LIS integrations.
     - Temporarily restrict organizational practitioners from conducting billable tele-consultations under that facility's license.
     - Emit an append-only `ORGANIZATION_STATUS_UPDATED` record into `audit_log`.

---

## ADR-BE-003: Multi-Tier Rate Limiting & Account Lockout Defense

### Status

Accepted / Required

### Context

Public authentication endpoints (`/v1/auth/login`, `/v1/auth/refresh`, `/v1/auth/register/*`) are prime targets for distributed credential stuffing, brute-force dictionary attacks, and denial-of-service attempts.

### Decision

1. **Two-Tier Rate Limiting Architecture**:
   - **Tier 1 (Network/IP Level)**: `@nestjs/throttler` with Redis or in-memory backing:
     - Global API: 100 requests per minute per IP.
     - Auth endpoints (`/v1/auth/*`): 5 requests per 60 seconds per IP.
   - **Tier 2 (Account/Email Level)**: Track failed consecutive login attempts per email in database/cache:
     - 5 consecutive failed passwords -> 15-minute temporary lockout.
     - Return HTTP `429 Too Many Requests` with `Retry-After: <seconds>` header.
2. **Rate Limit Headers**:
   - `X-RateLimit-Limit`: Maximum allowed requests in window.
   - `X-RateLimit-Remaining`: Remaining request allowance.
   - `X-RateLimit-Reset`: Unix epoch timestamp of window reset.

---

## ADR-BE-004: Anti-Enumeration & Standardized Generic Error Responses

### Status

Accepted / Required

### Context

Disclosing whether an email address is registered on the platform enables threat actors to enumerate patient and doctor accounts, facilitating targeted spear-phishing or identity correlation. Furthermore, unhandled exceptions that return raw Prisma or database driver errors disclose table structures, column names, and server paths.

### Decision

1. **Generic Authentication Rejection**:
   - Any failure in `POST /v1/auth/login` (email does not exist, password incorrect, role mismatch) must return an identical HTTP `401 Unauthorized` response:
     ```json
     {
       "statusCode": 401,
       "error": "Unauthorized",
       "message": "Invalid email or password"
     }
     ```
   - Standard timing equalization: Ensure constant-time password comparison (`bcrypt.compare` or `argon2.verify` even on non-existent user dummy hashes) to eliminate timing attacks.
2. **Global Sanitizing Exception Filter** (`HttpExceptionFilter`):
   - Catch all `Error`, `PrismaClientKnownRequestError`, and `HttpException`.
   - Never expose SQL queries, foreign key violations, or file paths in response bodies.
   - Map database conflicts (`P2002`) to clean generic messages (`"A record with this identifier already exists"`).

---

## ADR-BE-005: Broken Object-Level Authorization (BOLA / IDOR) Prevention

### Status

Accepted / Required

### Context

OWASP API Security #1 vulnerability is Broken Object Level Authorization (BOLA). If an endpoint accepts a resource ID (e.g. `GET /v1/phr/encounters/:id` or `GET /v1/patients/:id/records`), an authenticated user must not be able to view another patient's records simply by altering the UUID parameter.

### Decision

1. **Mandatory Ownership & Context Guards**:
   - Every service method fetching patient, observation, prescription, or consent records must include the requester's identity in the query:
     ```typescript
     // INSECURE:
     const record = await this.prisma.encounter.findUnique({ where: { id } });

     // SECURE (Patient Context):
     const record = await this.prisma.encounter.findFirst({
       where: { id, patient: { userId: currentUser.id } },
     });

     // SECURE (Practitioner Context with Active Consent):
     const record = await this.prisma.encounter.findFirst({
       where: {
         id,
         patient: {
           consents: {
             some: {
               practitionerId: currentPractitioner.id,
               status: 'active',
               expiresAt: { gt: new Date() },
             },
           },
         },
       },
     });
     ```
2. **Administrative Role Guarding**:
   - Super Admins and Compliance Admins may inspect records only if authorized under explicit regulatory audit workflows, generating a persistent access log.

---

## ADR-BE-006: Cryptographic Security, Password Hashing & National Identity Protection

### Status

Accepted / Required

### Context

Healthcare platforms store extremely sensitive credentials and national identity numbers (Pakistani CNIC). Breached databases must not expose plaintext credentials or easily reversible identity numbers.

### Decision

1. **Password Hashing Algorithm**:
   - Use **Argon2id** (memory cost: 65536 KB, iterations: 3, parallelism: 4) or **bcrypt** with cost factor >= 12.
   - Plaintext passwords must never be logged or stored.
2. **HMAC-SHA256 National Identity Hashing (CNIC)**:
   - Pakistani CNIC numbers (`42101-1234567-1`) must be normalized (`4210112345671`) and hashed using HMAC-SHA256 with a dedicated server-side pepper secret (`CNIC_HMAC_SECRET`).
   - Store the hash in `cnicHash` for deterministic lookup and an encrypted ciphertext in `cnicEncrypted` using AES-256-GCM for authorized clinical decryption.
3. **JWT Signing & Rotation**:
   - Sign JWT access tokens using RS256 (asymmetric private key) or cryptographically secure HS256 secret (minimum 256 bits).
   - Short access token lifespan: 15 minutes.
   - Refresh tokens: 7 days lifespan, cryptographically stored as SHA-256 hash in database with automatic rotation upon every refresh.

---

## ADR-BE-007: Clinical File Upload Validation & Stored XSS Prevention

### Status

Accepted / Required

### Context

Clinical reports, PMDC doctor licenses, and lab results are uploaded via multipart forms. Malicious actors could upload SVG files containing embedded `<script>` tags, disguised PHP/Node executables, or oversized files causing denial of service.

### Decision

1. **Multi-Stage File Upload Validation**:
   - **Size Limit**: 5 MB maximum per document (`limits: { fileSize: 5 * 1024 * 1024 }`).
   - **Allowed MIME Whitelist**: `application/pdf`, `image/jpeg`, `image/png`.
   - **SVG Rejection**: `image/svg+xml` and files with `.svg` extension are strictly prohibited.
2. **Magic Byte Inspection (Content Sniffing)**:
   - Validate the file header buffer using `file-type` to verify that the file's binary signature matches the declared MIME type before writing to storage.
   - Reject files where header bytes conflict with file extension.
3. **Safe Storage & Delivery**:
   - Store files on S3/MinIO using randomly generated UUID keys (`${crypto.randomUUID()}.pdf`). Never use user-supplied filenames on disk.
   - Serve files with defensive HTTP headers:
     - `Content-Disposition: attachment; filename="sanitized_export.pdf"`
     - `X-Content-Type-Options: nosniff`
     - `Content-Security-Policy: default-src 'none'`

---

## ADR-BE-008: Server-Side Request Forgery (SSRF) Defense on Outbound Calls

### Status

Accepted / Required

### Context

The backend communicates with external EHR systems, webhook endpoints, and the internal Python AI microservice (`healthdastaan-net:8000`). If user-controlled URLs are fetched without validation, attackers can probe internal Docker networks or cloud metadata services (`169.254.169.254`).

### Decision

1. **Outbound Request Whitelisting & IP Resolution Guard**:
   - When fetching external URLs or webhooks:
     - Disallow private, loopback, link-local, and reserved IP ranges:
       - `127.0.0.0/8` (Loopback)
       - `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16` (Private RFC 1918)
       - `169.254.169.254` (Cloud metadata / AWS / GCP / Azure)
       - `::1`, `fc00::/7`, `fe80::/10` (IPv6 loopback/private)
     - Validate resolved IP address via DNS lookup _before_ establishing socket connection.
     - Enforce `https:` protocol only for public endpoints.
2. **Internal AI Microservice Communication**:
   - Requests to the AI microservice must use static internal Docker hostnames (`http://ai-service:8000/`) hardcoded in environment variables (`AI_SERVICE_URL`), never derived from user input.

---

## ADR-BE-009: SQL Injection Prevention & PostgreSQL Row-Level Security (RLS)

### Status

Accepted / Required

### Context

SQL injection remains a catastrophic attack vector for databases containing Personal Health Records.

### Decision

1. **Parameterized Prisma Queries by Default**:
   - All database access must use Prisma ORM query builders (`findFirst`, `findMany`, `create`, `update`).
   - If raw SQL is strictly required for vector cosine distance calculations (`pgvector`), only use tagged template literals (`prisma.$queryRaw`):
     ```typescript
     // SECURE: Parameterized by Prisma
     await this.prisma.$queryRaw`
       SELECT id, content, 1 - (embedding <=> ${vector}::vector) as similarity
       FROM clinical_embeddings
       WHERE 1 - (embedding <=> ${vector}::vector) > 0.8
       ORDER BY similarity DESC
       LIMIT 5;
     `;

     // STRICTLY PROHIBITED:
     // prisma.$queryRawUnsafe(...) - FORBIDDEN in code reviews.
     ```
2. **PostgreSQL Row-Level Security (RLS)**:
   - Enable PostgreSQL RLS on multi-tenant tables (`encounters`, `prescriptions`, `patient_records`).
   - Set tenant / session context (`SET LOCAL app.current_tenant_id = '...'`) before transaction execution.

---

## ADR-BE-010: CSRF Protection & Strict CORS Boundaries

### Status

Accepted / Required

### Context

Improper CORS configuration allows arbitrary malicious websites in a clinician's browser to execute authenticated cross-origin requests.

### Decision

1. **Strict CORS Policy (`main.ts`)**:
   - Whitelist explicit origins configured via environment variables (`CORS_ALLOWED_ORIGINS`):
     - `http://localhost:3000` (Local Next.js)
     - `https://admin.healthdastaan.com` (Production Admin)
     - `https://app.healthdastaan.com` (Production Web)
   - Disallow wildcard `origin: '*'` when `credentials: true`.
   - Allowed methods: `GET, POST, PUT, PATCH, DELETE, OPTIONS`.
   - Allowed headers: `Authorization, Content-Type, Accept, X-Requested-With, Idempotency-Key`.
2. **SameSite Cookie Hardening**:
   - Session and refresh cookies must be set with:
     - `HttpOnly: true`
     - `Secure: true` (in production)
     - `SameSite: 'Lax'` or `'Strict'`

---

## ADR-BE-011: Webhook Cryptographic Signature Verification

### Status

Accepted / Required

### Context

When integrating external payment gateways (e.g. Easypaisa, JazzCash, Stripe) or lab information systems (LIS), unauthenticated webhook endpoints could be forged to falsely mark accounts as paid or verifications as completed.

### Decision

1. **Raw Body Buffer Capture**:
   - Configure NestJS body parser to preserve the raw request buffer on webhook routes (`/v1/webhooks/*`).
2. **HMAC-SHA256 Signature Verification**:
   - Compute `crypto.createHmac('sha256', secret).update(rawBody).digest('hex')`.
   - Perform constant-time comparison via `crypto.timingSafeEqual` against the received header signature.
   - Reject mismatches immediately with `400 Bad Request` and log the incident to security audit logs.

---

## ADR-BE-012: Structured Logging Sanitization & PII/PHI Redaction

### Status

Accepted / Required

### Context

Unfiltered server console logs frequently leak passwords, bearer tokens, patient names, CNICs, or prescription contents into stdout, disk logs, or log aggregators (Datadog, CloudWatch).

### Decision

1. **Global Logging Sanitizer Interceptor**:
   - Inspect all incoming request bodies and outgoing response bodies.
   - Automatically redact:
     - `password`, `temporaryPassword`, `currentPassword`, `newPassword` -> `[REDACTED]`
     - `accessToken`, `refreshToken`, `token`, `secret` -> `[REDACTED]`
     - `authorization` header -> `Bearer *****`
     - Pakistani CNIC (`^\d{5}-\d{7}-\d$`) -> `42101-*******-1`
     - Phone numbers -> `+92300*****67`
2. **Production Log Levels**:
   - Set log level to `['log', 'warn', 'error']` in production; disable verbose `debug` logging of full SQL queries in production environments.

---

## ADR-BE-013: Immutable Regulatory Audit Trail & Non-Repudiation

### Status

Accepted / Required

### Context

Healthcare compliance mandates that every administrative action, user suspension, doctor verification, and feature flag toggle must be permanently attributable to an authorized administrator.

### Decision

1. **Append-Only `audit_log` Table**:
   - Schema:
     ```prisma
     model AuditLog {
       id             String   @id @default(uuid())
       timestamp      DateTime @default(now())
       actorId        String
       actorEmail     String
       actorRole      String
       action         String   // USER_BLOCKED, DOCTOR_APPROVED, FLAG_TOGGLED, etc.
       targetResource String
       description    String
       severity       String   // info, warning, critical
       status         String   // success, failure
       metadata       Json?
       ipAddress      String?
       userAgent      String?

       @@index([action, timestamp])
       @@index([actorId])
       @@index([severity])
     }
     ```
2. **PostgreSQL Permission Lock**:
   - Revoke `UPDATE` and `DELETE` privileges on the `AuditLog` table for the standard application database user:
     ```sql
     REVOKE UPDATE, DELETE ON TABLE "AuditLog" FROM "healthdastaan_app";
     ```
   - Only `INSERT` and `SELECT` are permitted, guaranteeing complete log immutability.

---

## ADR-BE-014: Continuous Vulnerability Scanning & Supply Chain Hardening

### Status

Accepted / Required

### Context

Outdated dependencies in Node.js or Python packages can introduce known remote code execution (RCE) or denial of service vulnerabilities into the backend pipeline.

### Decision

1. **Automated CI/CD Gates**:
   - Run `npm audit --audit-level=high` on every pull request.
   - Run Python `pip-audit` or `safety check` on the AI microservice dependencies.
   - Configure Dependabot / Renovate for automated weekly security patching.
2. **Container Security**:
   - Build using minimal Node.js Alpine base images (`node:20-alpine`).
   - Execute container processes under an unprivileged user (`USER node`).

---

## ADR-BE-015: Instantaneous Access Token Invalidation via `tokenVersion` & Session Inspection API

### Status

Accepted / Recommended for Immediate Backend Implementation

### Context

When an administrator revokes a user's sessions via `POST /v1/admin/users/:id/revoke-tokens`, the backend updates active rows in the `refresh_tokens` table (`revokedAt = NOW()`).
However, access tokens (`accessToken`) are signed stateless JWTs with a 15-minute lifespan (`expiresIn: '15m'`). In `JwtStrategy.validate()`, the backend validates:

1. JWT cryptographic signature and expiration timestamp (`exp`).
2. User existence in `users` table.
3. User status (`user.status === 'blocked'` or `'suspended'`).

`JwtStrategy` **does not check whether refresh tokens were revoked**. Consequently:

- If a user is active, their client continues presenting the in-memory stateless JWT.
- For up to **15 minutes** (until the access token expires), the user can continue executing authenticated requests.
- Only when the access token expires and the browser attempts to rotate the token at `/v1/auth/refresh` does the backend reject the revoked refresh token and terminate the session.
- Conversely, when an admin **Blocks or Suspends** a user (`PATCH /v1/admin/users/:id/status`), the user is kicked out **instantly (0 seconds)** because `JwtStrategy` checks `user.status` on every request.

Furthermore, administrators currently cannot inspect active session devices (browser, IP, login time) because there is no `GET /v1/admin/users/:id/sessions` query endpoint.

### Decision

1. **Instant Access Token Invalidation via `tokenVersion` ($O(1)$ DB / Cached Lookup)**:
   - **Schema Migration**: Add an integer column `tokenVersion` to `model User` in `prisma/schema.prisma`:
     ```prisma
     model User {
       // ... existing fields
       tokenVersion Int @default(1) @map("token_version")
     }
     ```
   - **JWT Payload Inclusion**: When issuing access tokens in `auth.service.ts`:
     ```typescript
     const payload: JwtPayload = {
       sub: user.id,
       roles,
       tokenVersion: user.tokenVersion ?? 1,
       // ...
     };
     ```
   - **Guarded Validation in `JwtStrategy`** (`src/modules/auth/strategies/jwt.strategy.ts`):
     ```typescript
     if (payload.tokenVersion !== undefined && payload.tokenVersion < (user.tokenVersion ?? 1)) {
       throw new UnauthorizedException('Session has been revoked. Please sign in again.');
     }
     ```
   - **Instant Revocation Execution** (`src/modules/admin/admin.repository.ts`):
     When `revokeUserTokens(userId)` is triggered:
     ```typescript
     await client.user.update({
       where: { id: userId },
       data: { tokenVersion: { increment: 1 } },
     });
     await client.refreshToken.updateMany({
       where: { userId, revokedAt: null },
       data: { revokedAt: new Date() },
     });
     ```
     **Outcome**: The instant an administrator clicks "Revoke Sessions", all active access tokens across all devices immediately fail validation on their very next HTTP call (0ms delay).

2. **Session Inspection Endpoint (`GET /v1/admin/users/:id/sessions`)**:
   - Provide an administrative inspection route to query active `RefreshToken` entries:
     ```typescript
     @Get('users/:id/sessions')
     @Roles('super_admin', 'support_admin')
     @ApiOperation({ summary: 'List all active and recent device sessions for a user' })
     async getUserSessions(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
       return this.adminService.getUserSessions(id);
     }
     ```
   - Returns sanitized session items:
     ```json
     {
       "sessions": [
         {
           "id": "uuid",
           "ipAddress": "39.40.12.34",
           "userAgent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
           "createdAt": "2026-11-01T10:00:00.000Z",
           "expiresAt": "2026-11-08T10:00:00.000Z",
           "isRevoked": false
         }
       ]
     }
     ```

---

## Backend Implementation Checklist

| Subsystem / Task                   | Priority | Key Target File(s)                                    | Status / Action Needed                                                                                                   |
| ---------------------------------- | -------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| **Admin Provisioning DTO**         | **P0**   | `src/modules/admin/dto/create-admin.dto.ts`           | Complete. Whitelisted `fullName`, `email`, `password`, `roles`, `isSuperAdmin`, `department`, `phone`.                   |
| **Instant Token Invalidation**     | **P0**   | `prisma/schema.prisma` & `jwt.strategy.ts`            | **Recommended**. Add `tokenVersion` on User and increment in `revokeUserTokens` for 0ms access token revocation.         |
| **Session List API**               | **P1**   | `src/modules/admin/admin.controller.ts`               | **Recommended**. Add `GET /v1/admin/users/:id/sessions` returning `RefreshToken` IP and `userAgent`.                     |
| **Organization Status Mutation**   | **P0**   | `src/modules/organization/organization.controller.ts` | Complete. `PATCH /v1/admin/organizations/:id/status` accepts `status` and `reason`, revokes OAuth2 tokens on suspension. |
| **Authentication Rate Limiting**   | **P0**   | `src/modules/auth/auth.controller.ts`                 | Complete. `@Throttle({ default: { limit: 5, ttl: 60000 } })` applied to `/v1/auth/login`.                                |
| **Anti-Enumeration Error Mapping** | **P0**   | `src/modules/auth/auth.service.ts`                    | Complete. Standardized 401 error message to `"Invalid email or password"` with constant-time dummy hash verification.    |
| **BOLA Ownership Checks**          | **P1**   | `src/modules/phr/phr.service.ts`                      | Complete. Explicit patient/practitioner ID scoping on all encounter queries.                                             |
| **File Upload Magic Bytes**        | **P1**   | `src/modules/phr/upload.interceptor.ts`               | Complete. `file-type` binary sniffing and reject SVGs unconditionally.                                                   |
| **Audit Log Table Lock**           | **P1**   | `prisma/migrations/*`                                 | Complete. SQL migration revoking `UPDATE` and `DELETE` on `AuditLog`.                                                    |
| **Outbound SSRF Filter**           | **P2**   | `src/common/services/ssrf-filter.service.ts`          | Complete. DNS IP resolution against private RFC 1918 and cloud metadata blocks.                                          |
| **Log Sanitizer Interceptor**      | **P2**   | `src/common/interceptors/sanitize-log.interceptor.ts` | Complete. Mask passwords, tokens, CNICs, and phone numbers in stdout.                                                    |

---

> **End of Backend Decisions & Architecture Roadmap**
