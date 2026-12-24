# HealthDastaan UX Audit (Mobile, Web & Admin)

> **Status:** Current · **Last updated:** 2026-12-24 · **Scope:** FYP-I UI/UX Refinement (no new features)

---

## 1. Current Navigation Maps & Tap/Click Counts

### 1.1 Mobile App (`healthdastaanmobileapp`)

#### Patient Mode (`activeMode == 'patient'`)
- **Bottom Navigation Bar (5 tabs):**
  1. `Home` (`/home`)
  2. `Health record` / `Book of Life` (`/book-of-life`) — wraps onto 2 lines on 390px screens (`03-patient-home.png`)
  3. `Mental Health` (`/mental-health`) — wraps onto 2 lines (`03-patient-home.png`)
  4. `Doctors` (`/doctors`)
  5. `Profile` (`/profile`)
- **Drawer (`AppDrawer`):** Home, Book of Life, Vitals, Conditions, Documents, Mental Health, Doctors, My Appointments, Consent, Switch to Doctor mode (dual-role), Profile, System Status, Dark/Light Theme switch, Sign Out. *(Duplicates almost every bottom tab and Profile item — 12+ links.)*
- **Home Screen (`HomeTabScreen`):** Greeting card, AI Assistant (Preview) banner, Health Overview (Blood Type + Active Identifiers), 4 Quick Actions (`Find doctors`, `Mental Health`, `Health Records`, `My Consent`), Recent Activity (2 vitals). *(Missing: My Appointments, Log Vitals shortcut, Emergency Contacts.)*
- **Book of Life (`BookOfLifeTabScreen`):** 3-segment switcher (`Overview & Vitals`, `Diagnoses & Conditions`, `Lab Reports & Documents`), AppBar icons (Contacts, Export FHIR, Profile), FAB speed-dial (`Add Vital`, `Upload Report`, `Record Diagnosis`). *(Allergies & Medications are buried inside Drawer/Overview rather than top-level segments.)*
- **Profile (`ProfileTabScreen`):** Contact Verification, Change Requests, CNIC Reveal, Demographics, My Appointments, Consent, Access Audit Trail, Emergency Contacts, Language (`EN`/`اردو`), Mode Switch, Sign Out.

#### Doctor Mode (`activeMode == 'practitioner'`)
- **Bottom Navigation Bar (5 tabs):**
  1. `Home` (`DoctorHomeTab`)
  2. `Requests` (`DoctorRequestsTab`)
  3. `Appointments` (`DoctorAppointmentsScreen`)
  4. `Schedule` (`DoctorScheduleScreen`)
  5. `Profile` (`DoctorProfileTab`)
- **Home Screen (`DoctorHomeTab`):** AppBar `Patient` mode-switch button, Go-online prompt, Online/Offline switch, incoming Instant Request cards, Today's Next Appointment + counters, 4 Quick Actions (`Requests`, `Shared Patients`, `Fees`, `Received Consent`).
- **Profile (`DoctorProfileTab`):** Fees, Shared Patients, Received Consent, Profile Change Requests, Mode Switch, Language, Theme, Sign Out.

### 1.2 Web Portal (`healthdastaanweb`)
- **Doctor Sidebar (7 items):** `Dashboard` (`/doctor`), `Shared patients` (`/doctor/patients`), `Appointments` (`/doctor/schedule`), `Health records` (`/doctor/records`), `Mental health` (`/doctor/mental-health` — `PlannedState`), `Settings` (`/doctor/settings`), `Active sessions` (`/sessions`).
- **Org Sidebar (7 items):** `Dashboard` (`/org`), `Staff` (`/org/staff` — read-only memberships), `Reports` (`/org/reports` — `PlannedState`), `Audits` (`/org/audits` — actually Shared Patients + Lab/Diagnosis Writeback!), `Nodes` (`/org/nodes` — OAuth2 API Clients), `Settings` (`/org/settings`), `Active sessions` (`/sessions`).
- **Top Header (`PortalLayout`):** Mobile menu button, Brand link, Mode/Portal switch (`Org Portal` / `Doctor Portal` — hardcoded English), Language toggle (`EN`/`UR`), Theme toggle, Sign Out.

### 1.3 Admin Portal (`healthdastaanadmin`)
- **Grouped Sidebar (13 items filtered by 5 roles):**
  - *Overview:* `Dashboard` (`/`)
  - *People & Verification:* `User Management` (`/users`), `Identity & Merges` (`/identity`), `Practitioner Verification` (`/verification`), `Change Requests` (`/change-requests`), `Organizations` (`/organizations`)
  - *Operations & Compliance:* `Practitioner Categories` (`/categories`), `Payments` (`/payments`), `Feature Flags & APIs` (`/feature-flags`), `Audit Logs` (`/audit-logs`)
  - *Footer / Governance:* `Admin Governance` (`/admins` — `super_admin`), `Account` (`/account`), `Security` (`/security`), `Sign Out Session`
- **Top Header:** Sidebar toggle, Page Title (missing titles for `/security` and `/identity`), Operational pill, Theme toggle, User pill (`/account`). *(No Language/RTL switcher in Admin header.)*

---

## 2. Task Walkthroughs (Steps, Fields & Dead Ends)

| Task Group | App | Steps / Taps | Fields per Screen | Dead Ends / Friction Found |
|---|---|---|---|---|
| **Patient Registration & OTP** | Mobile | 3 wizard steps + 1 OTP screen (~8–10 taps) | Step 1: 4, Step 2: 4, Step 3: 3, OTP: 1–2 codes | Clean 3-step wizard, though `CompleteProfileScreen` afterward is a long unchunked single form if fields were skipped. |
| **Doctor Registration & Profile** | Web / Mobile | Web: **14-field single-page form** (`SignupForm.tsx`) → OTP → `/application`. Mobile: multi-section + `CompleteProfileScreen` (up to 8 fields + contact verify). | Web: 14 fields on 1 screen! | **Major friction on Web:** 14 fields (personal + password + category + PMDC + multi-select qualifications/specializations + year + bio + terms) dumped in one scrolling form. |
| **Log Vitals, Add Record, Timeline** | Mobile | Vitals: 2-step grid → entry (~4–5 taps, 1–2 fields). Condition: 2 taps, 2 fields. Allergy: 2 taps, **7 fields in a modal dialog**. Meds: 2 taps, 3 fields. | Allergy modal: **7 fields** (4 dropdowns) inside a cramped `AlertDialog`. Timeline: 0 fields, 1 tab tap. | **Allergy modal** is overcrowded; **Book of Life** lacks quick tabs for Medications & Allergies; Vitals grid was already improved. |
| **Find Doctor, Book Slot, Time Request, Request Consultation Now** | Mobile | Find: 1 tab + search. Book slot: 4–5 taps, 1–2 fields + payment sheet. Time Request: ~5 taps, 4 fields. Consultation Now: ~3–4 taps, 2 fields. | Reasonable (1–4 fields). | `DoctorsTabScreen` mixes directory search and `Available Now` strip; users looking for `My Appointments` must go to Drawer or Profile (not on Home quick actions). |
| **Grant / Revoke Consent, Access History** | Mobile | Grant: ~5–6 taps, **6–7 fields on one screen**. Revoke: 3 taps. Access History: 2 taps via Profile. | `GrantConsentScreen`: 6–7 fields at once (Grantee Type, Grantee picker, Data Type, Access Type, Purpose, Expiry, Notes). | `GrantConsentScreen` exposes technical FHIR terms (`observation`, `condition`, `treatment`, `care_coordination`) without progressive disclosure or presets. |
| **Doctor: Online/Offline, Requests, Fees, Schedule, Shared Patients** | Mobile / Web | Online/Offline: 1 tap/click. Accept/Decline: 1 tap/click. Fees: 3 fields (Mobile) / 8 fields in `Doctor Settings` (Web). Schedule: 5–7 fields (Web), 4 fields (Mobile). | Web `/doctor/records` combines patient selector + summary + FHIR JSON + encounter modal + Rx modal + correction inbox on one dense page. | Web `/doctor/records` exposes raw FHIR `$everything` JSON by default (`doctor-records-filled.png`), intimidating clinical users; Web `/doctor/schedule` mixes single & bulk slot creation in one form. |
| **Switch Doctor / Patient Mode** | Mobile / Web | 1 tap on AppBar (`Patient`) or Profile tile; 1 click in Web header. | 0 fields. | Web header button says `"Org Portal"` / `"Doctor Portal"` in hardcoded English even in Urdu mode (`doctor-home-ur-rtl.png`). |
| **Org: Staff, Audits, API Clients** | Web | `/org/staff` (0 fields, read-only), `/org/audits` (patient list + 5-field observation + 3-field diagnosis forms), `/org/nodes` (modal + revoke). | `/org/audits` combines two separate clinical forms with conflicting `h-9` height overrides. | **Misleading label:** `/org/audits` is named `"Audits"` in sidebar (`orgAudits`) even though it is the **Shared Patients & Lab/Diagnosis Writeback** workspace! `/org/staff` is read-only memberships with no explanation of why staff management isn't there. |
| **Admin: Verification, Categories, Change Requests, Users, Audits, Payments, Flags** | Admin | MFA Login: 2–4 steps. Verification: 3 steps (card → modal + PMDC checklist → approve/reject). Categories: 2–3 steps. Flags/Settings: 1–2 steps. | Verification modal mixes profile details, PMDC external check, uploaded documents, checklist, and rejection textarea in one long modal. | Clicking document cards in Verification (`div onClick`) is not keyboard-accessible; `/security` and `/identity` lack header titles; `PaginationBar` buttons are < 44px. |

---

## 3. Heuristic, HCI & WCAG 2.1 AA Scoring Summary

| Criterion | Mobile | Web | Admin | Key Findings |
|---|---|---|---|---|
| **Nielsen #1: Visibility of system status** | 4/5 | 4/5 | 4/5 | Good loading/offline banners; Mobile onboarding card accent stripe clips slightly; Admin `/security` & `/identity` missing page titles. |
| **Nielsen #2: Match between system & real world** | 3/5 | 2.5/5 | 4/5 | Web `/org/audits` is misnamed for clinical writeback; Web `/doctor/records` shows raw FHIR JSON; Mobile `GrantConsentScreen` uses raw `observation`/`treatment` jargon. |
| **Nielsen #4: Consistency & standards** | 3/5 | 3/5 | 3.5/5 | Admin uses deep Navy sidebar while Web uses flat white sidebar; Mobile bottom nav `"Health record"` & `"Mental Health"` wrap to 2 lines; Admin `PaginationBar` uses raw `slate-*` colors instead of `hd-*` tokens. |
| **Nielsen #6: Recognition rather than recall** | 3/5 | 3/5 | 4/5 | Mobile `AllergiesListScreen` has 7 fields in a popup; Web `SignupForm` has 14 fields on one page; `BookOfLife` hides Meds/Allergies behind Overview/Drawer. |
| **Hick's Law & Miller's 7±2** | 2.5/5 | 2.5/5 | 3.5/5 | Mobile Drawer has 12+ redundant items; Web `SignupForm` (14 fields) & Doctor `Settings` (5 cards) overload single screens. |
| **Fitts's Law & Touch Targets (48dp/44px)** | 4/5 | 3.5/5 | 2.5/5 | Admin `Switch` (`24px`), `PaginationBar` (`~26px`), native checkboxes, and modal tabs are `< 44px`. Web `PasswordField` toggle (`min-h-0`) and `SearchableMultiSelect` chips (`32px`) override the 44px rule. Mobile `_DrawerMenuItem` lacks explicit `minHeight: 48`. |
| **WCAG 2.1 AA Contrast & Semantics** | 3.5/5 | 4/5 | 3.5/5 | Mobile maps `colorScheme.outline` (`#737781`) to subtitle text (~4.5:1 borderline) and flattens M3 `surfaceContainer*`. Admin `Select.tsx` renders `helperText` in red `text-hd-danger`; `verification/page.tsx` doc card uses clickable `<div>`; `admins/page.tsx` password `<label>` lacks `htmlFor`. |
| **English & Urdu (RTL, Noto Nastaliq)** | 3/5 | 2.5/5 | 1/5 | **Admin:** `lang="en"` hardcoded, no RTL/Urdu UI switcher. **Web:** Quick-action cards (`doctor/page.tsx`), `PortalLayout` switch, `ActiveSessionsView`, `PaginationBar`, `DoctorAvailabilityPanel` are hardcoded English (`doctor-home-ur-rtl.png`); `html[dir="rtl"] body` forces `line-height: 36px` globally; missing `rtl:rotate-180` on `ChevronLeft`/`ChevronRight`/`LogOut`. **Mobile:** Inline `isUr ? ... : ...` and hardcoded English in `ProfileTabScreen`/`AppDrawer`; `NotoNastaliqUrdu` regular weight forced to `w700`/`w800` + `maxLines: 1` clipping risks. |

---

## 4. Prioritized Problem Table

| ID | App | Screen | Problem | Heuristic / Standard Broken | Severity | Screenshot |
|---|---|---|---|---|---|---|
| **UX-01** | Web | `/signup` (`SignupForm.tsx`) | 14-field registration form (personal, password, category, PMDC, multi-select qualifications/specializations, bio, terms) rendered as one long scrolling screen. | Progressive disclosure, Miller's 7±2, Hick's law | **Major** | [public-signup-doctor.png](screenshots/web/public-signup-doctor.png) |
| **UX-02** | Web | `/doctor` & shared UI | Quick-action cards (`doctor/page.tsx`), portal switch (`PortalLayout`), `ActiveSessionsView`, `PaginationBar`, and `DoctorAvailabilityPanel` show hardcoded English in Urdu RTL mode. | Consistency, Localization / RTL | **Major** | [doctor-home-ur-rtl.png](screenshots/web/doctor-home-ur-rtl.png) |
| **UX-03** | Web | `/org/audits` (`org/layout.tsx`) | Shared Patients & clinical writeback screen is labeled `"Audits"` in navigation (`orgAudits`), causing severe user confusion. | Nielsen #2 (Match real world), Recognition | **Major** | [org-audits-filled.png](screenshots/web/org-audits-filled.png) |
| **UX-04** | Mobile | Bottom Nav (`HomeShellScreen`) & Doctor Home | Patient `"Health record"` / `"Mental Health"` and Doctor `"Appointments"` wrap onto 2 lines (`"Appointmen\nts"`), and Doctor Home quick action `"Received Patient Consen..."` truncates. | Visual consistency, Fitts's law / scanability | **Major** | [03-patient-home.png](screenshots/mobile/03-patient-home.png), [08-doctor-home.png](screenshots/mobile/08-doctor-home.png) |
| **UX-05** | Mobile | `AllergiesListScreen` | Add Allergy popup forces 7 fields (4 dropdowns) inside a cramped `AlertDialog`. | Progressive disclosure, Miller's 7±2, Error prevention | **Major** | [16-patient-allergies.png](screenshots/mobile/16-patient-allergies.png) |
| **UX-06** | Mobile | `GrantConsentScreen` | 6–7 fields shown at once using raw technical terms (`observation`, `condition`, `treatment`), and the `"Clinical Data Scope"` label overlaps the `"Select Doctor / Practitioner *"` input border. | Nielsen #2, Progressive disclosure, Hick's law, Layout overlap | **Major** | [22-patient-grant-consent.png](screenshots/mobile/22-patient-grant-consent.png) |
| **UX-07** | Admin | `Switch`, `PaginationBar`, checkboxes, tabs | Interactive controls (`Switch` 24px, `PaginationBar` ~26px, native checkboxes, org modal tabs) fall below 44px touch target minimum. | WCAG 2.1 AA / Fitts's law (`44px`) | **Major** | [verification-filled.png](screenshots/admin/verification-filled.png) |
| **UX-08** | Admin | Global (`layout.tsx`, `Sidebar`, `Header`) | Admin portal hardcodes `lang="en"` with physical `left`/`right`/`pl`/`pr` classes and no Urdu/RTL support; `/security` and `/identity` lack header titles. | WCAG / Localization / Nielsen #1 | **Major** | [dashboard-filled.png](screenshots/admin/dashboard-filled.png) |
| **UX-09** | Web | `/doctor/records` | Raw FHIR `$everything` JSON block is prominent alongside clinical authoring, overwhelming non-technical clinicians. | Progressive disclosure, Nielsen #2 | **Major** | [doctor-records-filled.png](screenshots/web/doctor-records-filled.png) |
| **UX-10** | Mobile | `AppDrawer` & `HomeTabScreen` | Drawer lists 12+ links duplicating bottom tabs and Profile; `My Appointments` is missing from Patient Home quick actions. | Hick's law, Placement / Frequency | **Major** | [03-patient-home.png](screenshots/mobile/03-patient-home.png) |
| **UX-11** | Mobile | `BookOfLifeTabScreen` | Only 3 segments (`Overview & Vitals`, `Conditions`, `Documents`); Medications & Allergies require navigating through Drawer/cards. | Placement, Recognition over recall | **Minor** | [04-patient-book-of-life.png](screenshots/mobile/04-patient-book-of-life.png) |
| **UX-12** | Admin | `verification/page.tsx`, `admins/page.tsx`, `Select.tsx` | Verification doc cards use clickable `<div>` without keyboard semantics; `admins` password label lacks `htmlFor`; `Select` helper text renders in `text-hd-danger` red. | WCAG 2.1 AA (Keyboard, Labels, Error state) | **Major** | *(code-verified)* |
| **UX-13** | Web | `auth-fields.tsx`, `searchable-select.tsx`, `pagination-bar.tsx` | Password toggle (`min-h-0`) & multi-select chips (`32px`) violate 44px minimum; `pagination-bar` uses `hover:bg-black/5` (broken in dark) and lacks `rtl:rotate-180`. | WCAG 2.1 AA, Dark mode, RTL | **Minor** | *(code-verified)* |
| **UX-14** | Web | `globals.css` (Urdu RTL) | `html[dir="rtl"] body` forces `line-height: 36px` globally, cramping `h1` (`48px` display / `32px` headline) Urdu text (`ڈاکٹر پورٹل`). | Typography / Noto Nastaliq clipping | **Minor** | [doctor-home-ur-rtl.png](screenshots/web/doctor-home-ur-rtl.png) |
| **UX-15** | Mobile | `app_theme.dart`, `clinical_vitality_components.dart`, `profile_tab_screen.dart` | Secondary text uses `colorScheme.outline` (~4.5:1 borderline) instead of `onSurfaceVariant`; M3 `surfaceContainer*` flattened; hardcoded English in `ProfileTabScreen`/`AppDrawer`; `NotoNastaliqUrdu` `w700`+`maxLines: 1` clipping risk; `ClinicalCard` accent stripe clips rounded corners. | WCAG 2.1 AA Contrast, Typography, Consistency | **Minor** | [03-patient-home.png](screenshots/mobile/03-patient-home.png) |
| **UX-16** | Web & Admin | `PortalLayout` vs `Sidebar` | Web Doctor/Org portal uses flat white sidebar while Admin uses deep Navy `#002654` sidebar and Mobile uses Clinical Vitality cards — inconsistent shell hierarchy. | Nielsen #4 (Consistency) | **Minor** | [doctor-home-filled.png](screenshots/web/doctor-home-filled.png) |
