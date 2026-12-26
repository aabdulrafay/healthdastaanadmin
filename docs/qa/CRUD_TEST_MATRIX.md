# HealthDastaan CRUD & Profile Completion QA Matrix

> **Status:** Current · **Last updated:** 2026-12-26 · **Scope:** End-to-end CRUD and profile completion audit across `healthdastaanbackend`, `healthdastaanweb`, `healthdastaanadmin`, and `healthdastaanmobileapp`.

## 1. Summary

- **Before fixes:** Organization admin write endpoints, front-desk clinic slot/appointment endpoints, practitioner profile completion (`PATCH /v1/practitioners/me`), and patient profile completion (`PATCH /v1/phr/me/profile` -> `PATCH /v1/phr/me`) failed due to missing `'org_staff'` in `@Roles(...)` and DTO/field mismatches under `ValidationPipe` (`forbidNonWhitelisted: true`).
- **After fixes:** All verified endpoints and client flows pass with RBAC, `FIELD_LOCKED`, and RLS preserved.

---

## 2. CRUD Test Matrix (Before -> After)

### Patient (`patient.demo@healthdastaan.com`)

| Entity | Operation | Before | Status / Error Before | Cause | After | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| Auth/Me | Read | Works | `200` | — | **Works** | `GET /v1/auth/me` (`200`) |
| Profile | Read | Works | `200` | — | **Works** | `GET /v1/phr/me` (`200`) |
| Profile (Mobile) | Update (`nationality`, `national_id`) | **Fails** | `404` / `400 VALIDATION_FAILED` | Mobile called `/phr/me/profile` instead of `/phr/me`, sent `nationalId` instead of `POST /phr/me/identifiers`, and `UpdatePatientProfileDto` lacked `nationalityCode` | **Works** | Fixed `complete_profile_screen.dart` + `UpdatePatientProfileDto` |
| Vitals (BP, HR, Glucose, Temp, Weight, Height) | Create / Read / Update / Delete | Works | `201` / `200` | Requires `effectiveTime` and supported LOINC (`59408-5` for SpO2) | **Works** | `POST/PATCH /v1/phr/observations` (`201`/`200`) |
| Conditions | Create / Read / Update / Delete | Works | `201` / `200` | Soft-delete uses `verificationStatus: 'entered_in_error'` | **Works** | `POST/PATCH /v1/phr/conditions` (`201`/`200`) |
| Allergies | Create / Read / Update / Delete | Works | `201` / `200` | Soft-delete uses `verificationStatus: 'entered_in_error'` | **Works** | `POST/PATCH /v1/phr/allergies` (`201`/`200`) |
| Medications | Create / Read / Update / Delete | Works | `201` / `200` | Soft-delete uses `status: 'entered_in_error'` | **Works** | `POST/PATCH /v1/phr/medication-statements` (`201`/`200`) |
| Emergency Contacts | Create / Read / Update / Delete | Works | `201` / `200` | Name validated with `@IsPersonName()` (no digits) | **Works** | `POST/GET/PATCH/DELETE /v1/phr/me/contacts` |
| ICE Card | Read / Update | Works | `200` | — | **Works** | `GET/PATCH /v1/phr/me/ice-card` (`200`) |
| Documents | Read | Works | `200` | — | **Works** | `GET /v1/phr/documents` (`200`) |
| Consents & Access History | Read | Works | `200` | — | **Works** | `GET /v1/consents/me`, `/v1/access-log/me` (`200`) |
| Directory & Appointments | Read | Works | `200` | — | **Works** | `GET /v1/directory/practitioners`, `/v1/appointments/me` (`200`) |
| Time & Consultation Requests | Read | Works | `200` | — | **Works** | `GET /v1/appointment-requests/me`, `/v1/consultation-requests/me` (`200`) |
| Change Requests | Read | Works | `200` | — | **Works** | `GET /v1/me/profile-change-requests` (`200`) |

### Practitioner (`psychiatrist.demo@healthdastaan.local`, `dual.demo@healthdastaan.local`)

| Entity | Operation | Before | Status / Error Before | Cause | After | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| Auth/Me & Profile | Read | Works | `200` | — | **Works** | `GET /v1/auth/me`, `/v1/practitioners/me` (`200`) |
| Profile Completion | Update | **Fails** | `400 VALIDATION_FAILED` / `409 FIELD_LOCKED` | `UpdatePractitionerProfileDto` lacked `categoryReferenceCode`, `registrationAuthority`, `registrationNumber`, `specialtyCode`; web sent locked/default fields unconditionally | **Works** | Updated `UpdatePractitionerProfileDto`, `PractitionersService.updateMyProfile`, and `doctor/profile/complete/page.tsx` |
| Clinics & Affiliations | Read | Works | `200` | — | **Works** | `GET /v1/practitioners/me/clinics`, `/affiliations` (`200`) |
| Slots & Appointments | Read | Works | `200` | — | **Works** | `GET /v1/practitioners/me/slots`, `/appointments` (`200`) |
| Availability | Read / Update | Works | `200` | — | **Works** | `GET/PATCH /v1/practitioners/me/availability` (`200`) |
| Consultation & Appointment Requests | Read | Works | `200` | — | **Works** | `GET /v1/practitioners/me/consultation-requests`, `/appointment-requests` (`200`) |
| Correction Requests | Read | Works | `200` | — | **Works** | `GET /v1/phr/record-correction-requests` (`200`) |

### Organization & Front Desk (`staff.demo@healthdastaan.com`, `frontdesk.demo@healthdastaan.local`)

| Entity | Operation | Before | Status / Error Before | Cause | After | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| Org Profile | Read | Works | `200` | — | **Works** | `GET /api/proxy/organizations/me` (`200`) |
| Org Profile | Update | **Fails** | `403 FORBIDDEN` | `@Patch('me')` lacked `'org_staff'` in `@Roles(...)`; `seed.ts` seeded `staff.demo` as `OrgStaffRole.staff` instead of `owner` | **Works** | Fixed `@Roles('org_staff', 'org_owner', 'org_admin')` + `seed.ts` |
| Departments | Read | Works | `200` | — | **Works** | `GET /api/proxy/organizations/me/departments` (`200`) |
| Departments | Create / Update | **Fails** | `403 FORBIDDEN` | `@Post`/`@Patch` lacked `'org_staff'` in `@Roles(...)` | **Works** | Fixed `@Roles` + verified `201` in `fyp1-r1-r7-security.e2e-spec.ts` |
| Services | Create / Update | **Fails** | `403 FORBIDDEN` | `@Post`/`@Patch` lacked `'org_staff'` in `@Roles(...)` | **Works** | Fixed `@Roles` in `organizations.controller.ts` |
| Staff & Practitioners | Create / Update | **Fails** | `403 FORBIDDEN` | `@Post`/`@Patch` lacked `'org_staff'` in `@Roles(...)` | **Works** | Fixed `@Roles` in `organizations.controller.ts` |
| Affiliations | Read / Accept / Decline | **Fails** | `403 FORBIDDEN` | `@Get`/`@Post` on `practitioner-requests` lacked `'org_staff'` in `@Roles(...)` | **Works** | Fixed `@Roles` in `organizations.controller.ts` |
| API Clients | Create / Rotate / Delete | **Fails** | `403 FORBIDDEN` | `@Post`/`@Delete` on `api-clients` lacked `'org_staff'` in `@Roles(...)` | **Works** | Fixed `@Roles` in `organizations.controller.ts` |
| Front-Desk Slots & Bookings | Create / Read / Delete / Arrive / Complete / No-Show | **Fails** | `403 FORBIDDEN` | 9 endpoints in `appointments.controller.ts` lacked `'org_staff'` in `@Roles(...)` | **Works** | Fixed `@Roles` in `appointments.controller.ts` |

### Admin (`healthdastaanadmin`)

| Entity | Operation | Status | Evidence |
| --- | --- | --- | --- |
| Admins, Users, Practitioners, Organizations, Verification, Categories, Change Requests, Feature Flags, Payments, Audit Logs, MPI Merge, API Client Suspend/Restore | Read / Update / Approve / Suspend | **Works** | Covered by `adminService` unit tests (`84/84` PASS), Playwright E2E, and `fyp1-r1-r7-security.e2e-spec.ts` (`7/7` PASS) |

---

## 3. Profile Completion Deep Check Summary

1. **Patient (Mobile):** Fixed `PATCH /phr/me/profile` -> `PATCH /phr/me`, added `nationalityCode` to `UpdatePatientProfileDto` + `PhrService.updateProfile`, and routed `national_id` to `POST /phr/me/identifiers`.
2. **Practitioner (Web & Mobile):** Added `categoryReferenceCode`, `registrationAuthority`, `registrationNumber`, `specialtyCode` to `UpdatePractitionerProfileDto` + `PractitionersService.updateMyProfile` (with `PractitionerQualification` / `PractitionerSpecialization` sync and `FIELD_LOCKED` protection for approved doctors), updated Web `/doctor/profile/complete` to seed existing values, use active category `<Select>`, and send only editable/missing fields.
3. **Organization (Web):** Allowed `'org_staff'` through `RolesGuard` on `PATCH /v1/organizations/me` while `resolveAdminMembership` enforces `owner`/`admin` and `FIELD_LOCKED` protects verified fields.
