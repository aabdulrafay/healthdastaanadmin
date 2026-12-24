# HealthDastaan UX Refinement Plan

> **Status:** Proposed (Phase 1) · **Last updated:** 2026-12-24 · **Scope:** FYP-I UI/UX Refinement (no new features, no API/contract/security changes)

---

## 1. Screen Decomposition (Before → After)

| Screen / Flow                                         | Before                                                                                                                    | After                                                                                                                                                                                                                                                                                                                                                       |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Web Doctor Signup (`/signup`, `SignupForm.tsx`)**   | 14 fields (identity, password, category, PMDC, qualifications, specializations, year, bio, terms) in 1 long scroll.       | **3-step wizard with progress bar:** Step 1 _Account & Identity_ (Name, Email, Phone, Password + collapsible optional CNIC/DOB); Step 2 _Professional Details_ (Category cards/select → filtered Qualifications & Specializations + conditional PMDC); Step 3 _Optional Bio & Review_ ("More details" collapsed by default + Terms checkbox).               |
| **Web Org Registration (`/organization/register`)**   | 10 fields in 1 long form mixing facility and admin person details.                                                        | **2-step wizard:** Step 1 _Facility Details_ (Name, Type, Official Email, Phone, optional Reg # & Address under "More details"); Step 2 _Administrator Account_ (Admin Name, Email, Phone, Password).                                                                                                                                                       |
| **Mobile Complete Profile (`CompleteProfileScreen`)** | Up to 8 mixed fields + contact verification stacked on one page.                                                          | **Step-by-step checklist flow:** Show progress ("Step 1 of 2"), group into _Your Details_ (only missing fields) → _Verify Contact_ (inline OTP) → _Credentials_ (for unapproved doctors only), with "Save & Continue Later".                                                                                                                                |
| **Mobile Add Allergy (`AllergiesListScreen`)**        | 7 fields (4 dropdowns) crammed inside an `AlertDialog`.                                                                   | **2-step bottom sheet / screen:** Step 1 _What & Reaction_ (Substance + Reaction + Severity/Type quick chips instead of dropdowns); Step 2 _Optional Details_ ("More details" expandable section for Category, Criticality, Verification Status, Notes with sensible defaults).                                                                             |
| **Mobile Grant Consent (`GrantConsentScreen`)**       | 6–7 fields using raw FHIR jargon (`observation`, `treatment`, `care_coordination`).                                       | **3-step guided flow:** Step 1 _Who_ (Doctor/Clinic selector, skipped/pre-filled when opened from doctor); Step 2 _What & Access_ (Icon card grid for Vitals, Conditions, Meds, Allergies, Documents + plain "View only" / "View & Add" toggle); Step 3 _How Long_ (Preset chips: 7 days, 30 days, 90 days + collapsed "More details" for Purpose & Notes). |
| **Web Doctor Clinical Records (`/doctor/records`)**   | Patient list, clinical summary, raw FHIR `$everything` JSON, encounter/Rx modals, and correction inbox on one dense page. | **Focused Clinical Workspace:** Patient selector header → Tabbed Summary (_Overview_, _Prescriptions & Notes_, _Documents_, _Corrections_) → Raw FHIR `$everything` moved inside a collapsed _"Technical FHIR Export (JSON)"_ accordion.                                                                                                                    |
| **Web Doctor Schedule (`/doctor/schedule`)**          | Single slot + bulk recurring options mixed in one 7-field form.                                                           | **2-mode toggle:** _Single Slot_ (Date, Start, End, Type — 4 fields) vs _Repeat Slots_ (adds Interval + Date range only when toggled).                                                                                                                                                                                                                      |

---

## 2. Proposed Navigation Maps

### 2.1 Mobile App (`healthdastaanmobileapp`) — Max 5 Bottom Tabs, 1-Line Labels

#### Patient Mode

- **Bottom Navigation Bar (5 items, short 1-line labels):**
  1. `Home` (`/home`)
  2. `Records` (`/book-of-life`) _(replaces 2-line "Health record")_
  3. `Wellness` (`/mental-health`) _(replaces 2-line "Mental Health")_
  4. `Doctors` (`/doctors`)
  5. `Profile` (`/profile`)
- **Home Quick Actions (2×2 grid):** `Find Doctor` (`/doctors`), `My Visits` (`/appointments`), `Log Vitals` (`/phr/observations/add`), `Share Records` (`/consent`).
- **Records (`BookOfLifeTabScreen`) Segments:** Expand segmented tabs or quick pills for _Overview & Timeline_, _Vitals_, _Conditions_, _Meds & Allergies_, _Documents_.
- **Profile Tab (Settings & Rare Actions):** Demographics, Emergency Contacts, Contact Verification, Change Requests, CNIC Reveal, Access History, Language (`EN`/`اردو`), Theme, Switch to Doctor Mode (if dual-role), System Status, Sign Out.
- **Drawer (`AppDrawer`):** Slimmed down to Mode Switch, Quick Emergency Contacts, Profile/Settings, System Status, and Sign Out (removing 8+ duplicate links).

#### Doctor Mode

- **Bottom Navigation Bar (5 items):** `Home`, `Requests`, `Visits` (`Appointments`), `Schedule`, `Profile`.
- **Home Quick Actions:** Big Online/Offline status card, Incoming Requests strip, Today's Next Visit, 2×2 shortcuts (_Requests_, _Patients_, _Fees_, _Consents_).
- **Profile Tab:** Consultation Fees (Day/Night), Shared Patients, Received Consents, Profile Change Requests, Switch to Patient Mode, Language, Theme, Sign Out.

### 2.2 Web Portal (`healthdastaanweb`)

- **Doctor Sidebar (grouped, consistent Navy/Surface hierarchy):**
  - _Clinical:_ `Dashboard` (`/doctor`), `Shared Patients` (`/doctor/patients`), `Clinical Workspace` (`/doctor/records`)
  - _Practice:_ `Schedule & Visits` (`/doctor/schedule`), `Mental Health` (`/doctor/mental-health`, coming soon badge)
  - _Account:_ `Profile & Fees` (`/doctor/settings`), `Active Sessions` (`/sessions`)
- **Org Sidebar:**
  - _Facility:_ `Dashboard` (`/org`), `Shared Patients & Entry` (`/org/audits` — route kept for compatibility, label changed from "Audits"!), `API Clients` (`/org/nodes`)
  - _Team & Reports:_ `Memberships` (`/org/staff`), `Reports` (`/org/reports`, coming soon badge)
  - _Account:_ `Organization Settings` (`/org/settings`), `Active Sessions` (`/sessions`)
- **Header:** Localized Mode Switch (`Switch to Org Portal` / `Switch to Doctor Portal`), `EN`/`اردو` toggle, Theme toggle, Sign Out.

### 2.3 Admin Portal (`healthdastaanadmin`)

- Keep the 5-role-filtered grouped sidebar (`Overview`, `People & Verification`, `Operations & Compliance`, `Governance` footer).
- Fix missing header titles for `/identity` (_Identity & MPI Governance_) and `/security` (_MFA & Recovery Security_).
- Add `EN` / `اردو` (RTL) switcher in `Header` using logical Tailwind properties (`start-0`, `ps-*`, `pe-*`).

---

## 3. Benchmark Research (4 Health Apps)

1. **Sehat Kahani:** Uses a prominent _"Talk to a Doctor Now"_ card at the top of the home screen alongside scheduled bookings, with clear online/offline availability badges. **Adopt:** Keep Mobile `Available Now` prominent on `Doctors` & Home, and give doctors a single clear `Go Online` status card.
2. **Marham:** Separates doctor discovery filters (specialty, fee range, online/in-person) from booking confirmation, showing exact PKR fee and clinic/video badge before tapping Book. **Adopt:** Clear PKR day/night fee badges on doctor cards and concise 2-step booking confirmation.
3. **Oladoc:** Uses short 1-word bottom navigation labels (`Home`, `Doctors`, `Visits`, `Records`, `More`) so labels never wrap on narrow 360–390px phones. **Adopt:** Shorten Patient bottom nav labels to `Home`, `Records`, `Wellness`, `Doctors`, `Profile`.
4. **MyChart (Epic):** Groups medical records into clear category tiles (_Medications_, _Test Results_, _Allergies_, _Health Summary_), hides raw technical/FHIR exports under secondary "Download / Share" menus, and uses plain-language consent ("Who can see my record"). **Adopt:** Plain-English consent wizard, collapsed technical FHIR `$everything` JSON in Web `/doctor/records`, and explicit Meds/Allergies access inside `Records`.

---

## 4. Unified Design Tokens (`Clinical Vitality`)

Synced across `healthdastaanbackend/docs/02-architecture/design-tokens.json`, Flutter `app_theme.dart`, and Web/Admin `tokens.css` + `@theme inline`:

### 4.1 Color Palette & WCAG AA Contrast

| Token           | Light Mode                     | Dark Mode                 | Paired Foreground & Contrast                                      |
| --------------- | ------------------------------ | ------------------------- | ----------------------------------------------------------------- |
| `primary`       | `#002654` (Deep Clinical Navy) | `#8DA8DE`                 | `#FFFFFF` on `#002654` (~14.5:1); `#002654` on `#8DA8DE` (~6.8:1) |
| `secondary`     | `#006B5F` (Clinical Teal)      | `#9CEFDF`                 | `#FFFFFF` on `#006B5F` (~6.4:1); `#003831` on `#9CEFDF` (~11.6:1) |
| `accent`        | `#9CEFDF`                      | `#005047`                 | `#003831` (Light) / `#9CEFDF` (Dark)                              |
| `background`    | `#F7F9FF`                      | `#0B131E`                 | `text-primary` `#121D27` (~16.1:1) / `#F1F5F9` (~15.4:1)          |
| `surface`       | `#FFFFFF`                      | `#111C2A`                 | `text-secondary` `#434750` (~9.2:1) / `#CBD5E1` (~10.5:1)         |
| `surface-muted` | `#EDF4FF`                      | `#162436`                 | Used for tonal cards, table headers, hover states                 |
| `border`        | `#737781`                      | `#8D929D`                 | >= 3.0:1 UI component contrast against `surface`                  |
| `success`       | `#00613F` (`bg: #DBF5E9`)      | `#9CEAC8` (`bg: #12382A`) | >= 4.5:1 text contrast                                            |
| `warning`       | `#744100` (`bg: #FEF3C7`)      | `#FFE09A` (`bg: #48310D`) | >= 4.5:1 text contrast                                            |
| `danger`        | `#93000A` (`bg: #FFDAD6`)      | `#FFDAD6` (`bg: #541C24`) | >= 4.5:1 text contrast                                            |
| `info`          | `#0B3C78` (`bg: #D7E3FF`)      | `#ABC7FE` (`bg: #1F3D6B`) | >= 4.5:1 text contrast                                            |

### 4.2 Typography, Spacing, Radii & Component Rules

- **Fonts:** `Plus Jakarta Sans` (Latin, weights 400/600/700/800); `Noto Nastaliq Urdu` (Urdu, weight `400` without synthetic bolding, scale-aware line heights `28–80px` instead of hardcoded `36px` on RTL `body`).
- **Spacing Scale:** `4, 8, 12, 16, 20, 24, 32, 40, 48` (8 compact, 16 form fields, 24 card groups, 32 sections).
- **Radii & Elevation:** Controls `12px`, Cards/Dialogs `16px`, Chips `9999px`; `raised` (`0 1px 4px`), `floating` (`0 4px 16px`), `overlay` (`0 12px 32px`).
- **Component Standards:**
  - **Buttons:** Primary (`bg-hd-primary text-hd-primary-foreground`), Secondary (`border-hd-border bg-hd-surface`), Danger (`bg-hd-destructive text-hd-destructive-foreground`), Disabled (`opacity-60` with `text-disabled`). Minimum height `44px` web/admin, `48dp` mobile.
  - **Inputs & Errors:** Persistent label above field, helper text in `text-secondary` (never `text-danger`), inline `role="alert"` error text below field.
  - **Status Chips:** Pill (`9999px`) with icon + text (never color-only): _Online_ (`success`), _Offline_ (`surface-muted` + `text-secondary`), _Busy / Pending_ (`warning`), _Verified / Approved_ (`success`), _Rejected / Blocked_ (`danger`).
  - **States:** Shimmer/spinner loading, friendly empty state with icon + 1 CTA, error banner with `Retry` button + request ID, offline banner at top of shell, `ConfirmDialog` with required reason for destructive actions.

---

## 5. Plain-English & Urdu Copy Improvements

| Context            | Current Copy                     | Proposed Plain English                                   | Proposed Urdu                                                  |
| ------------------ | -------------------------------- | -------------------------------------------------------- | -------------------------------------------------------------- |
| Web Org Nav        | `Audits`                         | `Shared Patients`                                        | `مشترکہ مریض`                                                  |
| Mobile Bottom Nav  | `Health record`, `Mental Health` | `Records`, `Wellness`                                    | `ریکارڈز`, `ذہنی صحت`                                          |
| Consent Data Types | `observation`, `condition`       | `Vitals & Labs`, `Diagnoses`                             | `علامات اور لیب`, `تشخیص`                                      |
| Consent Purpose    | `treatment`, `care_coordination` | `Medical care`, `Team follow-up`                         | `طبی علاج`, `ٹیم فالو اپ`                                      |
| Empty Patients     | `No shared patients found.`      | `No patients have shared records with you yet.`          | `ابھی تک کسی مریض نے اپنا ریکارڈ شیئر نہیں کیا۔`               |
| Offline Banner     | `No internet connection.`        | `You're offline. Check your connection and we'll retry.` | `انٹرنیٹ دستیاب نہیں۔ کنکشن چیک کریں، ہم دوبارہ کوشش کریں گے۔` |

---

## 6. Prioritized Rollout Slices (Phase 2)

| Slice                                                             | Priority | Scope                                                                                                                                                                                                                                                                                                           | Files Changed                                                                                                                                                                               | Risk   | Tests to Add / Update                                                                                                                          | Est.    |
| ----------------------------------------------------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| **Slice 1: Shared Theme & Token Alignment**                       | **P1**   | Unify `tokens.css` (web/admin), `app_theme.dart` (fix `onSurfaceVariant` & M3 `surfaceContainer*`), RTL `Noto Nastaliq` line-height rules, `ClinicalCard` clipping fix.                                                                                                                                         | `healthdastaanmobileapp/lib/app/theme/*`, `clinical_vitality_components.dart`; `healthdastaanweb/src/app/globals.css`, `tokens.css`; `healthdastaanadmin/app/tokens.css`, `app/globals.css` | Low    | Mobile golden test (`design_system_golden_test.dart`), Web & Admin Axe tests (`u1-contrast-axe.spec.ts`)                                       | 2–3 hrs |
| **Slice 2: Shared UI Components, Touch Targets & Hardcoded i18n** | **P1**   | Admin `Switch`, `PaginationBar` (`hd-*` tokens + 44px), `Select` helper color, keyboard doc card; Web `PasswordField`, `SearchableMultiSelect`, `PaginationBar` (i18n + dark + RTL icons), localized `PortalLayout`/`doctor/page.tsx`; Mobile `AppDrawer` & `ProfileTabScreen` ARB strings + 48dp drawer items. | Admin `components/ui/*`, `Header.tsx`, `Sidebar.tsx`; Web `components/ui/*`, `PortalLayout.tsx`, `messages/*.json`; Mobile `app_drawer.dart`, `app_*.arb`                                   | Low    | Admin `ThemeAndLoaders.test.tsx`, `PaginationBar.test.tsx`; Web `pagination-bar.test.tsx`, Playwright EN/UR; Mobile `app_drawer_test.dart`     | 3–4 hrs |
| **Slice 3: Mobile Navigation & Screen Decomposition**             | **P1**   | 1-line bottom nav (`Home`, `Records`, `Wellness`, `Doctors`, `Profile`), slim `AppDrawer`, Home `My Visits` quick action, step-based `AllergiesListScreen` sheet, 3-step `GrantConsentScreen` wizard, step-by-step `CompleteProfileScreen`.                                                                     | `home_shell_screen.dart`, `home_tab_screen.dart`, `book_of_life_tab_screen.dart`, `allergies_list_screen.dart`, `grant_consent_screen.dart`, `complete_profile_screen.dart`, `app_*.arb`    | Medium | Widget tests for bottom tabs, quick actions, allergy & consent wizards, doctor/patient mode switch                                             | 4–5 hrs |
| **Slice 4: Web Portal Decomposition & Placement**                 | **P1**   | 3-step `SignupForm` wizard, 2-step `OrganizationRegistrationForm` wizard, rename `orgAudits` nav to `Shared Patients`, collapse FHIR JSON in `/doctor/records`, 2-mode slot form in `/doctor/schedule`.                                                                                                         | `SignupForm.tsx`, `OrganizationRegistrationForm.tsx`, `org/layout.tsx`, `doctor/records/page.tsx`, `doctor/schedule/page.tsx`, `messages/*.json`                                            | Medium | Update `registration-forms.test.tsx`, `s2-4-onboarding.spec.ts`, `cr02-refinement.spec.ts`, `m7-3-schedule.spec.ts`, `u1-contrast-axe.spec.ts` | 4–5 hrs |
| **Slice 5: Admin RTL, Header Titles & Modal Polish**              | **P2**   | Add `/identity` & `/security` `PAGE_TITLES`, logical RTL CSS classes (`start-0`, `border-e`), optional EN/UR toggle in Admin Header, label `htmlFor` in `admins/page.tsx`.                                                                                                                                      | `admin/Header.tsx`, `Sidebar.tsx`, `admins/page.tsx`, `verification/page.tsx`, `app/layout.tsx`                                                                                             | Low    | Update `SidebarAndLayout.test.tsx`, `u1-contrast-axe.spec.ts` (include `/security`)                                                            | 2–3 hrs |
