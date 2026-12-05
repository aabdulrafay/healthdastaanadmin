import { test, expect } from '@playwright/test';

// Credentials injected exclusively via environment variables / CI secrets.
// When secrets are not set in isolated CI or offline environments, a synthetic mock session is used.
const TEST_ADMIN_EMAIL = process.env.TEST_ADMIN_EMAIL || 'admin.synthetic@healthdastaan.local';
const TEST_ADMIN_PASSWORD = process.env.TEST_ADMIN_PASSWORD || 'Synthetic@AdminPass2026';

const SYNTHETIC_PATIENT_A = {
  id: '550e8400-e29b-41d4-a716-446655440001',
  givenName: 'Muhammad',
  familyName: 'Ali Khan',
  birthDate: '1985-06-15',
  gender: 'male',
  userId: 'usr-synthetic-001',
  identifiers: [
    { id: 'ident-001', idType: 'cnic_hash', value: '4210112345671', isVerified: true },
    { id: 'ident-002', idType: 'phone', value: '+923001234567', isVerified: true },
  ],
  createdAt: '2026-01-10T10:00:00.000Z',
  updatedAt: '2026-01-10T10:00:00.000Z',
};

const SYNTHETIC_PATIENT_B = {
  id: '550e8400-e29b-41d4-a716-446655440002',
  givenName: 'M.',
  familyName: 'Ali',
  birthDate: '1985-06-15',
  gender: 'male',
  userId: null,
  identifiers: [
    { id: 'ident-003', idType: 'cnic_hash', value: '4210112345671', isVerified: true },
    { id: 'ident-004', idType: 'phone', value: '+923001234567', isVerified: false },
  ],
  createdAt: '2026-02-14T14:30:00.000Z',
  updatedAt: '2026-02-14T14:30:00.000Z',
};

const SYNTHETIC_REVIEW_TASK = {
  id: 'task-synthetic-777',
  patientId: SYNTHETIC_PATIENT_A.id,
  candidatePatientId: SYNTHETIC_PATIENT_B.id,
  primaryPatientId: SYNTHETIC_PATIENT_A.id,
  matchScore: 75,
  matchReason: 'Matched on: CNIC hash match (+50), Phone match (+25) (score: 75)',
  status: 'open',
  createdAt: '2026-03-01T08:00:00.000Z',
  patient: SYNTHETIC_PATIENT_A,
  candidatePatient: SYNTHETIC_PATIENT_B,
  primaryPatient: SYNTHETIC_PATIENT_A,
};

const SYNTHETIC_MERGE_HISTORY = [
  {
    id: 'hist-synthetic-901',
    patientId: SYNTHETIC_PATIENT_A.id,
    otherPatientId: SYNTHETIC_PATIENT_B.id,
    action: 'merge',
    reason: 'Duplicate patient record merged during clinical review.',
    doneByUserId: '629568d8-6b55-43d4-a977-98d8db237b37',
    createdAt: '2026-03-02T09:15:00.000Z',
    snapshot: {
      sourceIdentifiers: SYNTHETIC_PATIENT_B.identifiers,
      movedClinicalRecordIds: { encounter: ['enc-001'] },
    },
  },
];

test.describe('M3 Identity Management End-to-End Workflows', () => {
  test.beforeEach(async ({ page }) => {
    test.skip(
      !process.env.TEST_ADMIN_EMAIL || !process.env.TEST_ADMIN_PASSWORD,
      'Skipping authenticated M3 Identity workflows: TEST_ADMIN_EMAIL / TEST_ADMIN_PASSWORD not set'
    );

    // If running without live backend credentials, mock authentication endpoint and shell telemetry
    if (!process.env.TEST_ADMIN_EMAIL) {
      await page.route('**/api/proxy/auth/login', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            accessToken: 'synthetic-test-access-token',
            refreshToken: 'synthetic-test-refresh-token',
            user: {
              id: '629568d8-6b55-43d4-a977-98d8db237b37',
              roles: ['admin', 'super_admin'],
              role: 'super_admin',
              email: TEST_ADMIN_EMAIL,
              fullName: 'Super Administrator',
            },
          }),
        });
      });

      await page.route('**/api/proxy/admin/**', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: [] }),
        });
      });

      await page.route('**/api/proxy/audit/**', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: { items: [], total: 0 } }),
        });
      });

      await page.route('**/api/proxy/organizations/**', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: [] }),
        });
      });
    }

    // Intercept identity proxy endpoints to provide synthetic test data
    await page.route('**/api/proxy/identity/review-tasks*', async (route) => {
      const url = route.request().url();
      if (url.includes('/task-synthetic-777/resolve')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: {
              task: { ...SYNTHETIC_REVIEW_TASK, status: 'confirmed_same' },
              mergeResult: { message: 'Patient merge completed successfully' },
            },
          }),
        });
      } else if (url.includes('/task-synthetic-777')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: SYNTHETIC_REVIEW_TASK,
          }),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: {
              items: [SYNTHETIC_REVIEW_TASK],
              meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
            },
          }),
        });
      }
    });

    await page.route('**/api/proxy/identity/detect-duplicates', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            tasksCreatedCount: 1,
            tasksSkippedCount: 0,
            reviewTaskIds: ['task-synthetic-777'],
            message: 'Duplicate detection completed: 1 task created, 0 skipped.',
          },
        }),
      });
    });

    await page.route('**/api/proxy/identity/merge', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            message: 'Patient merge completed successfully',
            historyId: 'hist-synthetic-901',
            targetPatientId: SYNTHETIC_PATIENT_A.id,
            sourcePatientId: SYNTHETIC_PATIENT_B.id,
            identifiersMoved: 2,
            clinicalRecordsMoved: { encounters: 1 },
          },
        }),
      });
    });

    await page.route('**/api/proxy/identity/patients/*/merge-history*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            items: SYNTHETIC_MERGE_HISTORY,
            meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
          },
        }),
      });
    });

    await page.route('**/api/proxy/identity/patients/*/records*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            patientId: SYNTHETIC_PATIENT_A.id,
            patientName: 'Muhammad Ali Khan',
            totalRecords: 1,
            records: [
              {
                id: 'enc-test-101',
                resourceType: 'encounter',
                display: 'Routine General Consultation',
                date: '2026-03-15T10:00:00Z',
                status: 'finished',
              },
            ],
          },
        }),
      });
    });

    await page.route('**/api/proxy/identity/merge/*/undo', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            message: 'Patient merge successfully reversed',
            restoredPatientId: SYNTHETIC_PATIENT_B.id,
            targetPatientId: SYNTHETIC_PATIENT_A.id,
          },
        }),
      });
    });

    await page.route('**/api/proxy/identity/move-record', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            message: 'Clinical record reassigned successfully',
            recordId: 'enc-test-101',
            resourceType: 'encounter',
            sourcePatientId: SYNTHETIC_PATIENT_A.id,
            targetPatientId: SYNTHETIC_PATIENT_B.id,
            cascadedChildrenCount: 3,
          },
        }),
      });
    });

    // Login as Super Admin
    await page.goto('/login');
    await page.getByLabel(/Administrator Email/i).fill(TEST_ADMIN_EMAIL);
    await page.getByLabel(/Security Password/i).fill(TEST_ADMIN_PASSWORD);
    await page.getByRole('button', { name: /Sign In to Console/i }).click();

    // Wait for Dashboard to confirm successful login
    await expect(page.getByText(/HealthDastaan Services: Running Smoothly/i)).toBeVisible({
      timeout: 10000,
    });
  });

  test('Workflow 1: Loads Review Tasks Queue and verifies masked candidate signals', async ({
    page,
  }) => {
    // Navigate to Identity page
    await page.getByRole('link', { name: /Identity & Merges/i }).click();
    await expect(page).toHaveURL(/\/identity/);
    await expect(page.getByText('Master Patient Index & Identity Management')).toBeVisible();

    // Verify Telemetry Cards
    await expect(page.getByText('Open Review Tasks')).toBeVisible();
    await expect(page.getByText('MPI Matching Engine')).toBeVisible();

    // Verify Review Task in table
    await expect(page.getByText('Muhammad Ali Khan')).toBeVisible();
    await expect(page.getByText('M. Ali')).toBeVisible();
    await expect(page.getByText(/CNIC: 42101-\*{7}-1/).first()).toBeVisible();
    await expect(page.getByText('75 / 100')).toBeVisible();
  });

  test('Workflow 2: Opens Comparison Modal and resolves task with surviving patient selection', async ({
    page,
  }) => {
    await page.getByRole('link', { name: /Identity & Merges/i }).click();
    await expect(page).toHaveURL(/\/identity/);

    // Click "Compare & Resolve"
    await page.getByRole('button', { name: /Compare & Resolve/i }).click();

    // Verify Comparison Modal is open
    await expect(page.getByText('Duplicate Candidate Identity Comparison')).toBeVisible();
    await expect(page.getByText('Algorithmic Identity Matching Evidence')).toBeVisible();

    // Verify Both Candidate Cards render demographics
    await expect(page.getByText('Primary Patient Record (A)')).toBeVisible();
    await expect(page.getByText('Candidate Duplicate (B)')).toBeVisible();

    // Click "Confirm Same (Merge)"
    await page.getByRole('button', { name: /Confirm Same \(Merge\)/i }).click();

    // Verify ConfirmDialog opens with clinical justification requirement
    await expect(page.getByText('Confirm Identity Match & Execute Merge')).toBeVisible();
    await page
      .getByPlaceholder(/Specify the clinical verification reason/i)
      .fill('Verified matching CNIC and physical medical file in hospital registry.');

    // Execute Merge Resolution
    await page.getByRole('button', { name: 'Execute Patient Merge' }).click();

    // Modal closes upon successful resolution
    await expect(page.getByText('Duplicate Candidate Identity Comparison')).not.toBeVisible({
      timeout: 10000,
    });
  });

  test('Workflow 3: Executes direct Patient Merge Tool outside the review queue', async ({
    page,
  }) => {
    await page.getByRole('link', { name: /Identity & Merges/i }).click();
    await expect(page).toHaveURL(/\/identity/);

    // Click "New Patient Merge" in the header toolbar
    await page.getByRole('button', { name: /New Patient Merge/i }).click();
    await expect(page.getByText('Patient Record Merge Tool')).toBeVisible();

    // Fill Source and Target Patient
    await page.getByLabel(/Source Patient Record/i).fill(SYNTHETIC_PATIENT_B.id);
    await page.getByLabel(/Primary Patient Record/i).fill(SYNTHETIC_PATIENT_A.id);

    // Verify Data Safety Warning is present
    await expect(page.getByText(/Master Patient Index Consolidation Rules/i)).toBeVisible();

    // Fill Reason
    await page
      .getByPlaceholder(/Patient verified at front desk/i)
      .fill('Confirmed duplicate from duplicate phone registration.');

    // Click "Proceed to Confirmation"
    await page.getByRole('button', { name: /Proceed to Confirmation/i }).click();

    // Confirm Merge in ConfirmDialog
    await page.getByRole('button', { name: /Confirm & Execute Merge/i }).click();

    // Verify modal closes
    await expect(page.getByText('Patient Record Merge Tool')).not.toBeVisible();
  });

  test('Workflow 4: Reassigns mislinked clinical record with Encounter cascade warning', async ({
    page,
  }) => {
    await page.getByRole('link', { name: /Identity & Merges/i }).click();
    await expect(page).toHaveURL(/\/identity/);

    // Click "Move Mislinked Record"
    await page.getByRole('button', { name: /Move Mislinked Record/i }).click();
    await expect(page.getByText('Move Mislinked Clinical Record')).toBeVisible();

    // Verify Encounter cascade warning banner
    await expect(page.getByText(/Encounter Relinking Cascade Rule/i)).toBeVisible();

    // Fill fields
    await page.getByLabel(/Source Patient Record/i).fill(SYNTHETIC_PATIENT_A.id);
    await page.getByLabel(/Target Patient Record/i).fill(SYNTHETIC_PATIENT_B.id);

    // Select verified clinical record from retrieved list
    await expect(page.getByText('Select Existing Clinical Record')).toBeVisible();
    await page.locator('#clinical-record-select').selectOption('enc-test-101');
    await expect(page.getByText('Routine General Consultation', { exact: true })).toBeVisible();
    await expect(page.getByText(/Record ID:\s*enc-test-101/i)).toBeVisible();

    await page
      .getByPlaceholder(/Blood panel erroneously filed/i)
      .fill('Incorrect patient selected by clerical staff during intake.');

    // Click "Proceed to Reassignment"
    await page.getByRole('button', { name: /Proceed to Reassignment/i }).click();

    // Confirm in dialog
    await page.getByRole('button', { name: /Execute Reassignment/i }).click();

    // Modal closes
    await expect(page.getByText('Move Mislinked Clinical Record')).not.toBeVisible();
  });

  test('Workflow 5: Inspects Identity History and executes privileged Undo Merge', async ({
    page,
  }) => {
    await page.getByRole('link', { name: /Identity & Merges/i }).click();
    await expect(page).toHaveURL(/\/identity/);

    // Click "Audit History" in header toolbar
    await page.getByRole('button', { name: /Audit History/i }).click();
    await expect(page.getByText('Patient Identity & Merge Correction History')).toBeVisible();

    // Fill Patient identifier in search input
    await page
      .getByPlaceholder(
        /Enter Patient Record (UUID|Identifier) to view full identity correction trail/i
      )
      .fill(SYNTHETIC_PATIENT_A.id);
    await page.getByRole('button', { name: /Search History/i }).click();

    // Verify merge history entry is displayed
    await expect(page.getByText('Merge', { exact: true })).toBeVisible();
    await expect(
      page.getByText('Duplicate patient record merged during clinical review.')
    ).toBeVisible();

    // Verify "Undo Merge" button is available for Super Admin
    await expect(page.getByRole('button', { name: /Undo Merge/i })).toBeVisible();
    await page.getByRole('button', { name: /Undo Merge/i }).click();

    // Verify Undo confirmation dialog
    await expect(page.getByText(/Confirm Patient Merge Reversal/i)).toBeVisible();
    await page
      .getByPlaceholder(/Mandatory reason for reversing this merge action/i)
      .fill('Attending physician confirmed separate patient identities.');
    await page.getByRole('button', { name: /Execute Reversal/i }).click();
  });

  test('Workflow 6: Triggers Duplicate Detection scan modal', async ({ page }) => {
    await page.getByRole('link', { name: /Identity & Merges/i }).click();
    await expect(page).toHaveURL(/\/identity/);

    // Click "Run Duplicate Scan" button
    await page.getByRole('button', { name: /Run Duplicate Scan/i }).click();
    await expect(page.getByText('Run Master Patient Index Duplicate Detection')).toBeVisible();

    // Click "Execute Duplicate Scan"
    await page.getByRole('button', { name: /Execute Duplicate Scan/i }).click();

    // Verify scan result feedback
    await expect(page.getByText(/Duplicate detection completed/i).first()).toBeVisible({
      timeout: 5000,
    });

    // Click Done to close
    await page.getByRole('button', { name: 'Done' }).click();
    await expect(page.getByText('Run Master Patient Index Duplicate Detection')).not.toBeVisible();
  });
});
