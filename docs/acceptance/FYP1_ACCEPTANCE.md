# FYP-I End-to-End Acceptance Record

- **Date:** 2026-12-26
- **Branch:** `hassanzahid`
- **Accounts:** Synthetic test accounts only (`test.*@healthdastaan.local`). No real personal data, CNICs, phone numbers, emails, or credentials are recorded.
- **Verification Basis:** Automated E2E suites (`healthdastaanbackend/test/*.e2e-spec.ts`), Web Playwright (`healthdastaanweb/e2e/*.spec.ts` — 103/103), Admin Playwright (`healthdastaanadmin/e2e/*.spec.ts` — 29/29), Mobile Widget/Contract suites (`healthdastaanmobileapp/test/`), and `docs/demo/` live HAPI/FHIR & external FHIR scripts.

---

## Acceptance Flows Summary (Flows 1–9)

| Flow       | Description                                                                                                                                              | Result   | Evidence & Screenshots                                                                                                                                                                                              |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Flow 1** | Patient registers (dual OTP) → completes profile → logs vitals (BMI shown) → edits a vital → opens the ICE card                                          | **PASS** | `uc01-uc05.e2e-spec.ts`, `phr.e2e-spec.ts`, `fyp1-r1-r7-security.e2e-spec.ts` (R1 BMI, R2 ICE card), `r1_r2_bmi_ice_test.dart`, `add_observation_grid_test.dart`                                                    |
| **Flow 2** | Doctor registers → admin verifies → doctor goes online → patient requests a consultation → doctor accepts; time request → confirm; slot → test payment   | **PASS** | `uc01-uc05.e2e-spec.ts`, `payments-b3.e2e-spec.ts`, `part_c_availability_requests_test.dart`, `admin/e2e/` (`admin-detail-en-light.png` in `docs/05-quality/reports/ui-review/`), `web/e2e/cr02-refinement.spec.ts` |
| **Flow 3** | Patient grants consent → doctor views records → doctor submits a clinical note → patient sees it in timeline → patient views access history              | **PASS** | `uc07-uc12.e2e-spec.ts`, `use-cases.e2e-spec.ts`, `consent.e2e-spec.ts`, `web/e2e/p7-bff-flows.spec.ts`                                                                                                             |
| **Flow 4** | Organization registers → admin verifies → org admin adds staff and department → doctor requests affiliation → org accepts                                | **PASS** | `organizations.e2e-spec.ts`, `fyp1-gaps.e2e-spec.ts`, `fyp1-r1-r7-security.e2e-spec.ts` (R3), `web/e2e/fyp1-gaps.spec.ts`                                                                                           |
| **Flow 5** | Doctor creates a clinic → front desk creates a slot → books a patient → marks Arrived → doctor marks Completed                                           | **PASS** | `fyp1-gaps.e2e-spec.ts`, `fyp1-r1-r7-security.e2e-spec.ts` (R5, R6), `web/e2e/fyp1-gaps.spec.ts`                                                                                                                    |
| **Flow 6** | Org clinical staff uploads a document with consent → patient sees it in records (`front_desk` blocked)                                                   | **PASS** | `fyp1-r1-r7-security.e2e-spec.ts` (R4: org clinical upload + `front_desk` 403 + patient record listing)                                                                                                             |
| **Flow 7** | External API client gets token → posts Observation → reads `Patient/$everything` → patient revokes consent → gets 403 → admin suspends client → gets 403 | **PASS** | `fyp1-gaps.e2e-spec.ts`, `fyp1-r1-r7-security.e2e-spec.ts` (R7: suspend/restore), `docs/demo/external-fhir/demo.sh`, `admin/e2e/`                                                                                   |
| **Flow 8** | Admin views audit log ("Approved by <name>"), toggles a category, views payments                                                                         | **PASS** | `admin.e2e-spec.ts`, `payments-b3.e2e-spec.ts`, `admin/e2e/` (`admin-dashboard-en-light.png`, `admin-confirmation-en-light.png`)                                                                                    |
| **Flow 9** | English and Urdu (right-to-left) spot-check on the main screens                                                                                          | **PASS** | `web/e2e/u1-contrast-axe.spec.ts` & `u3-visual.spec.ts` (EN/UR + light/dark), `mobile/test/wizard_test.dart`, `vitals_and_fixes_test.dart`, `docs/05-quality/reports/ui-review/u1/`                                 |

---

## Step-by-Step Verification Matrix

### Flow 1 — Patient Onboarding, Vitals, BMI & ICE Card (`FR-001`, `FR-007`, `FR-014`)

1. **Dual-OTP Registration:** `POST /v1/auth/register/patient` + `POST /v1/auth/verify-otp` (phone + email) creates permanent `User` and `Patient` only after both channels verify (`uc01-uc05.e2e-spec.ts`). **PASS**
2. **Profile Completion:** `/v1/auth/me` returns `profileStatus` and `missingFields`; patient completes demographics (`phr.e2e-spec.ts`). **PASS**
3. **Log Vitals & BMI Calculation (R1):** Logging weight (`70 kg`) and height (`175 cm`) via `POST /v1/phr/observations` computes `bmi: 22.9` (`normal`) in `GET /v1/phr/observations/latest`; missing height returns `"Add height"` prompt on mobile `AddObservationScreen` (`fyp1-r1-r7-security.e2e-spec.ts`, `r1_r2_bmi_ice_test.dart`). **PASS**
4. **Edit Vital:** `PATCH /v1/phr/observations/:id` recalculates `bmi` when weight/height changes (`phr.e2e-spec.ts`). **PASS**
5. **Emergency ICE Card (R2):** `GET /v1/phr/me/ice-card` returns name, blood group, allergies, active conditions, current medications, and emergency contacts; `PATCH /v1/phr/me/ice-card` persists section visibility toggles; mobile caches for offline viewing (`fyp1-r1-r7-security.e2e-spec.ts`, `r1_r2_bmi_ice_test.dart`). **PASS**

### Flow 2 — Doctor Onboarding, Online Availability, Instant & Slot Appointments (`UC-03`, `UC-04`, `G4`, `G6`)

1. **Doctor Registration & Category Credentials:** `POST /v1/auth/register/practitioner` enforces active mental-health categories (`psychiatrist`, `clinical_psychologist`, `counselor`) and per-category credential rules (`cr02-refinement.spec.ts`). **PASS**
2. **Admin Verification:** MFA-verified `verification_admin` / `super_admin` approves practitioner via `POST /v1/admin/practitioners/:id/approve` (`admin-detail-en-light.png`). **PASS**
3. **Online Availability & Instant Consultation:** `PATCH /v1/practitioners/me/availability` (`online`), `GET /v1/directory/practitioners/available-now`, `POST /v1/consultation-requests`, and `POST /v1/practitioners/me/consultation-requests/:id/accept` (`part_c_availability_requests_test.dart`). **PASS**
4. **Slotless Time Request & Slot Booking + Test Payment:** `POST /v1/appointment-requests` + doctor confirm; `POST /v1/appointments` + `payments` test checkout (`payments-b3.e2e-spec.ts`). **PASS**

### Flow 3 — Consent, Shared Clinical Notes, Timeline & Access History (`UC-06..UC-10`)

1. **Grant Consent:** `POST /v1/consents` grants scoped `read`/`write` access (`consent.e2e-spec.ts`). **PASS**
2. **Doctor Views Shared Records & Submits Note:** `GET /v1/shared/patients/:id/summary` and `POST /v1/shared/patients/:id/observations` (`uc07-uc12.e2e-spec.ts`). **PASS**
3. **Patient Timeline & Access History:** `GET /v1/phr/me/timeline` displays authored record; `GET /v1/access-log/me` returns cursor-paginated audit entries (`use-cases.e2e-spec.ts`). **PASS**

### Flow 4 — Organization Registration, Staff, Departments & Affiliations (`FR-044`, `FR-057`, `FR-064`)

1. **Organization Registration & Verification:** OTP-first `POST /v1/organizations/register` and admin approval (`organizations.e2e-spec.ts`). **PASS**
2. **Staff & Departments:** Org admin invites staff and creates departments/services on `/org/staff` and `/org/departments` (`web/e2e/fyp1-gaps.spec.ts`). **PASS**
3. **Practitioner Affiliation Request (R3):** Doctor submits `POST /v1/practitioners/me/affiliations` (`pending`), org admin accepts via `POST /v1/organizations/me/affiliations/:id/accept` (`active`), doctor can leave (`DELETE /v1/practitioners/me/affiliations/:id`), all audit-logged (`fyp1-r1-r7-security.e2e-spec.ts`). **PASS**

### Flow 5 — Clinic Scheduling, Front Desk Slots, Arrival & Completion (`FR-067`, `FR-069`)

1. **Clinic Creation & Front-Desk Slots (R5):** Doctor creates clinic; front desk creates slot (`POST /v1/organizations/me/slots`) with overlap/past guards and cannot withdraw booked slots (`DELETE /v1/organizations/me/slots/:id` -> `409`) (`fyp1-r1-r7-security.e2e-spec.ts`). **PASS**
2. **Front-Desk Booking, Arrival & Completion (R6):** Front desk books patient, marks `Arrived` (`POST /v1/appointments/:id/arrive`), doctor marks `Completed` (`POST /v1/appointments/:id/complete`) or `No-show` (`POST /v1/appointments/:id/no-show`); all transitions audit-logged (`fyp1-r1-r7-security.e2e-spec.ts`, `web/e2e/fyp1-gaps.spec.ts`). **PASS**

### Flow 6 — Organization Clinical Document Upload (`FR-061`)

1. **Consent-Gated Upload (R4):** Org clinical staff uploads document via `POST /v1/shared/patients/:patientId/documents` with active `documents` write consent; stored in R2/object storage, queued to HAPI outbox as `DocumentReference`, and visible in patient's records with organization attribution. `front_desk` and missing-consent requests receive `403` (`fyp1-r1-r7-security.e2e-spec.ts`). **PASS**

### Flow 7 — External FHIR API & Admin Client Suspension (`FR-062`, `FR-080`, `FR-084`)

1. **OAuth2 Token & FHIR R4 Ingestion/Retrieval:** `POST /v1/auth/client-credentials`, `POST /v1/fhir/Observation`, `GET /v1/fhir/patients/:id/$everything`, consent revocation -> immediate `403` (`fyp1-gaps.e2e-spec.ts`, `docs/demo/external-fhir/demo.sh`). **PASS**
2. **Platform Admin Suspend/Restore (R7):** `PATCH /v1/admin/api-clients/:id/suspend` (with required reason) immediately invalidates existing client tokens with `403 API_CLIENT_SUSPENDED`; `/org/nodes` shows `"Suspended by platform"`; `PATCH /v1/admin/api-clients/:id/restore` restores access (`fyp1-r1-r7-security.e2e-spec.ts`). **PASS**

### Flow 8 — Admin Audit Log, Category Toggles & Payments (`CR-02-05`, `CR-02-10`)

1. **Audit Log, Categories & Payments:** Audit logs display `"<Actor Name>"` (`admin-dashboard-en-light.png`); `super_admin` toggles category active status/capabilities with reason (`admin-confirmation-en-light.png`); `/payments` displays read-only payment ledger (`admin.e2e-spec.ts`, `payments-b3.e2e-spec.ts`). **PASS**

### Flow 9 — English & Urdu (RTL) Spot-Check (`U03`, `WCAG 2.1 AA`)

1. **Web & Mobile Bilingual RTL:** Playwright Axe + visual suite verifies English (LTR) and Urdu (RTL) in light and dark modes across web routes (`u1-contrast-axe.spec.ts`, `u3-visual.spec.ts` — 103/103 PASS); mobile widget suite verifies Urdu RTL (`wizard_test.dart`, `vitals_and_fixes_test.dart`, `add_observation_grid_test.dart`). **PASS**
