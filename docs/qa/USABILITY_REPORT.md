# HealthDastaan FYP-I Usability Report & SUS Pack

- **Date:** 2026-12-26
- **Scope:** Core end-to-end tasks across Patient (Mobile), Practitioner (Web & Mobile), Organization Admin / Front Desk / Clinical Staff (Web), and Platform Admin (Admin Portal).

## 1. Core Task Walkthroughs (Steps, Time, Errors & Confusion Points)

| Role                                              | Core Task Flow                                                                                                                                                                                      | Steps (Before -> After) | Est. Time | Errors / Confusion Observed                                                                                                                                                         | Heuristic(s)                                            |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| **Patient (Mobile)**                              | Register (OTP) -> Complete profile -> Log vitals -> Allergy & medication -> Upload doc -> Grant consent -> Book slot -> Request consultation now -> ICE card -> Revoke consent                      | 28 -> 26 taps           | ~4m 30s   | Register step indicator & AddObservation header overflowed at `360px` Urdu + 2x text (`DEF-M01`, `DEF-M02`); AI preview overflowed with open keyboard (`DEF-M03`).                  | Consistency, Flexibility & Efficiency, Error Prevention |
| **Practitioner (Web & Mobile)**                   | Register -> Complete profile & credentials -> Set day/night fees & schedule -> Go online -> Accept request -> View shared records -> Add note -> Complete appointment -> Switch Doctor/Patient mode | 22 -> 22 steps          | ~4m 00s   | Password toggle overlapped input on `/login` & `/signup` (`DEF-W02`); `/doctor/profile/complete` previously omitted pre-seeded category/authority fields (resolved prior to audit). | Recognition over Recall, Error Prevention               |
| **Org Admin / Front Desk / Clinical Staff (Web)** | Register org -> Add department & staff -> Accept affiliation -> Create API client; Front desk: create slot -> book patient -> mark arrived; Clinical staff: upload doc                              | 18 -> 18 steps          | ~3m 15s   | All `/org/*` routes rendered cleanly across `320`–`1440` with zero overlaps/overflows; `/services` `"Get started"` links had 21px height (`DEF-W01`).                               | Aesthetic & Minimalist Design, Accessibility            |
| **Platform Admin (Admin Portal)**                 | MFA sign-in -> Verify doctor & org -> Approve change request -> Merge duplicate patients -> Suspend API client -> Read audit log                                                                    | 16 -> 16 steps          | ~3m 00s   | `/login` password toggle overlapped input (`DEF-A01`) and `"Need help?"` link was 21px tall (`DEF-A02`).                                                                            | Error Prevention, Accessibility                         |

## 2. Heuristic Findings & Fixes Applied

1. **Flexibility & Efficiency of Use / Visibility of System Status (`DEF-M01`, `DEF-M02`, `DEF-M03`):**
   - Fixed horizontal `RenderFlex` overflows on `RegisterScreen` step labels and `AddObservationScreen` vital headers at narrow widths (`360px`), Urdu RTL, and `2.0x` system text scaling.
   - Fixed `AiAssistantPreviewScreen` vertical overflow when the on-screen keyboard opens by placing the safety banner and message thread inside a scrollable `ListView` above the pinned composer.
2. **Error Prevention & Target Separation (`DEF-W01`, `DEF-W02`, `DEF-A01`, `DEF-A02`):**
   - Separated password visibility toggles from `<Input>` hit boxes in `healthdastaanweb` (`PasswordField`) and `healthdastaanadmin` (`/login`), preventing accidental button taps when focusing the password field on `320px`/`375px` screens.
   - Enlarged `"Get started"` (`/services`) and `"Need help?"` (Admin `/login`) links to meet `44px` minimum touch target height.

## 3. "Needs Separate Fix" Items (Non-UI / Workflow / Backend)

- **Web BFF `Secure` Cookie over Plain HTTP Localhost (`healthdastaanweb/src/lib/bff-cookies.ts`):** `setAuthCookies` sets `secure: true` unconditionally, which causes HTTP `127.0.0.1` local test browsers to reject session cookies unless accessed via HTTPS or Playwright cookie injection. Kept untouched per security scope; document/evaluate `process.env.NODE_ENV === 'production'` gating separately.
- **Physical Device iOS / Safari / Android Cutout Testing:** Cannot be executed on Windows-only CI/local setup; tracked in `UI_AUDIT_RESULTS.md`.

---

## 4. Ready-to-Use System Usability Scale (SUS) Questionnaire (For 5 Evaluators)

### Instructions for Test Facilitator

1. Recruit 5 participants covering Patient, Practitioner, Organization Staff, and Admin roles (using synthetic test accounts only).
2. Ask each participant to complete their role's core task list from Section 1 without hints, recording completion time and any confusion.
3. Immediately after the session, ask the participant to rate each of the 10 statements below from **1 (Strongly Disagree)** to **5 (Strongly Agree)**.
4. **Scoring formula:**
   - For odd items (1, 3, 5, 7, 9): `score = response - 1`
   - For even items (2, 4, 6, 8, 10): `score = 5 - response`
   - Multiply the sum of all 10 item scores by `2.5` to get a participant's SUS score (`0`–`100`). Average across the 5 participants (target `>= 68` benchmark).

### SUS Statements (1 = Strongly Disagree … 5 = Strongly Agree)

1. I think that I would like to use HealthDastaan frequently. `[ 1 | 2 | 3 | 4 | 5 ]`
2. I found HealthDastaan unnecessarily complex. `[ 1 | 2 | 3 | 4 | 5 ]`
3. I thought HealthDastaan was easy to use. `[ 1 | 2 | 3 | 4 | 5 ]`
4. I think that I would need the support of a technical person to be able to use HealthDastaan. `[ 1 | 2 | 3 | 4 | 5 ]`
5. I found the various functions in HealthDastaan were well integrated. `[ 1 | 2 | 3 | 4 | 5 ]`
6. I thought there was too much inconsistency in HealthDastaan. `[ 1 | 2 | 3 | 4 | 5 ]`
7. I would imagine that most people would learn to use HealthDastaan very quickly. `[ 1 | 2 | 3 | 4 | 5 ]`
8. I found HealthDastaan very cumbersome to use. `[ 1 | 2 | 3 | 4 | 5 ]`
9. I felt very confident using HealthDastaan. `[ 1 | 2 | 3 | 4 | 5 ]`
10. I needed to learn a lot of things before I could get going with HealthDastaan. `[ 1 | 2 | 3 | 4 | 5 ]`

### Score Sheet Template

| Participant | Role                    | Q1  | Q2  | Q3  | Q4  | Q5  | Q6  | Q7  | Q8  | Q9  | Q10 | SUS Score |
| ----------- | ----------------------- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --------- |
| P1          | Patient                 |     |     |     |     |     |     |     |     |     |     |           |
| P2          | Practitioner            |     |     |     |     |     |     |     |     |     |     |           |
| P3          | Org Admin / Front Desk  |     |     |     |     |     |     |     |     |     |     |           |
| P4          | Dual Role (Doc/Patient) |     |     |     |     |     |     |     |     |     |     |           |
| P5          | Platform Admin          |     |     |     |     |     |     |     |     |     |     |           |
| **Mean**    | —                       | —   | —   | —   | —   | —   | —   | —   | —   | —   | —   | **/ 100** |
