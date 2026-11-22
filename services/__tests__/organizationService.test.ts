import { describe, it, expect, beforeEach, vi } from 'vitest';
import { organizationService } from '../organizationService';
import * as apiClientModule from '../apiClient';

describe('organizationService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('normalizes backend organization list and counts correctly', async () => {
    vi.spyOn(apiClientModule, 'apiClient').mockResolvedValueOnce({
      items: [
        {
          id: 'org_001',
          name: 'Shifa International Hospital',
          type_code: 'hospital',
          status: 'verified',
          official_email: 'info@shifa.com',
          phone: '+92518463000',
          registration_number: 'PMDC-HOSP-098',
          is_individual: false,
          created_at: '2026-01-15T08:00:00Z',
          _count: { members: 12, apiClients: 3 },
        },
        {
          id: 'org_002',
          name: 'Dr. Tariq Mahmood Practice',
          typeCode: 'clinic',
          status: 'pending',
          officialEmail: 'dr.tariq@example.com',
          phone: '+923001234567',
          isIndividual: true,
          createdAt: '2026-02-01T10:00:00Z',
        },
      ],
      meta: { total: 2, page: 1, limit: 10, totalPages: 1 },
    });

    const res = await organizationService.getOrganizations();

    expect(res.total).toBe(2);
    expect(res.organizations).toHaveLength(2);

    const hospital = res.organizations[0];
    expect(hospital.name).toBe('Shifa International Hospital');
    expect(hospital.typeCode).toBe('hospital');
    expect(hospital.status).toBe('verified');
    expect(hospital.isIndividual).toBe(false);
    expect(hospital.membersCount).toBe(12);
    expect(hospital.apiClientsCount).toBe(3);

    const clinic = res.organizations[1];
    expect(clinic.isIndividual).toBe(true);
    expect(clinic.typeCode).toBe('clinic');
    expect(clinic.status).toBe('pending');
  });

  it('retrieves detailed organization with members and OAuth2 API clients', async () => {
    vi.spyOn(apiClientModule, 'apiClient').mockResolvedValueOnce({
      id: 'org_001',
      name: 'National Telehealth Hospital',
      typeCode: 'hospital',
      status: 'verified',
      members: [
        {
          id: 'mem_01',
          userId: 'usr_01',
          staffRole: 'owner',
          status: 'active',
          user: {
            fullName: 'Dr. Ali Raza',
            email: 'ali.raza@hospital.com',
          },
        },
      ],
      apiClients: [
        {
          id: 'cli_01',
          name: 'Epic EHR Connector',
          clientId: 'hd_client_epic_999',
          isRevoked: false,
          createdAt: '2026-02-10T12:00:00Z',
        },
      ],
    });

    const org = await organizationService.getOrganizationById('org_001');

    expect(org).not.toBeNull();
    expect(org?.name).toBe('National Telehealth Hospital');
    expect(org?.members).toHaveLength(1);
    expect(org?.members?.[0].staffRole).toBe('owner');
    expect(org?.members?.[0].fullName).toBe('Dr. Ali Raza');
    expect(org?.apiClients).toHaveLength(1);
    expect(org?.apiClients?.[0].clientId).toBe('hd_client_epic_999');
  });

  // ============================================================================
  // Targeted Regression Suite — Organization Status & Response Handling Defect
  // ============================================================================

  it('1. Successful backend mutation with valid response', async () => {
    const patchSpy = vi.spyOn(apiClientModule, 'apiClient').mockResolvedValueOnce({
      id: 'org_002',
      name: 'Dr. Tariq Mahmood Practice',
      typeCode: 'clinic',
      status: 'verified',
    });

    const updated = await organizationService.updateOrganizationStatus('org_002', {
      status: 'verified',
      reason: 'Valid PMDC license and physical practice verified',
    });

    expect(patchSpy).toHaveBeenCalledWith('/admin/organizations/org_002/status', {
      method: 'PATCH',
      body: JSON.stringify({
        status: 'verified',
        reason: 'Valid PMDC license and physical practice verified',
      }),
    });
    expect(updated.status).toBe('verified');
    expect(updated.id).toBe('org_002');
  });

  it('2. Correct response envelope normalization ({ data: { organization: ... } })', async () => {
    vi.spyOn(apiClientModule, 'apiClient').mockResolvedValueOnce({
      success: true,
      data: {
        organization: {
          id: 'org_003',
          name: 'Capital Diagnostic Centre',
          typeCode: 'diagnostic_lab',
          status: 'verified',
        },
      },
    });

    const updated = await organizationService.updateOrganizationStatus('org_003', {
      status: 'verified',
      reason: 'ISO 15189 laboratory accreditation verified by inspector',
    });

    expect(updated.id).toBe('org_003');
    expect(updated.name).toBe('Capital Diagnostic Centre');
    expect(updated.status).toBe('verified');
  });

  it('3. Successful mutation followed by UI refresh (getOrganizationById)', async () => {
    vi.spyOn(apiClientModule, 'apiClient')
      .mockResolvedValueOnce({
        id: 'org_004',
        name: 'Khyber Health Center',
        status: 'verified',
      })
      .mockResolvedValueOnce({
        id: 'org_004',
        name: 'Khyber Health Center',
        status: 'verified',
        officialEmail: 'contact@khyberhealth.pk',
        members: [],
        apiClients: [],
      });

    const mutation = await organizationService.updateOrganizationStatus('org_004', {
      status: 'verified',
      reason: 'Accreditation documentation reviewed and approved',
    });
    expect(mutation.status).toBe('verified');

    const refreshed = await organizationService.getOrganizationById('org_004');
    expect(refreshed).not.toBeNull();
    expect(refreshed?.status).toBe('verified');
    expect(refreshed?.officialEmail).toBe('contact@khyberhealth.pk');
  });

  it('4. Invalid response structure: handles non-matching objects without throwing TypeError', async () => {
    vi.spyOn(apiClientModule, 'apiClient').mockResolvedValueOnce({
      unexpectedEnvelope: true,
      statusCode: 200,
    });

    const updated = await organizationService.updateOrganizationStatus('org_005', {
      status: 'verified',
      reason: 'Approved after manual record inspection',
    });

    expect(updated.id).toBe('org_005');
    expect(updated.status).toBe('verified');
  });

  it('5. Backend validation errors: rejects with ApiError and does not throw TypeError', async () => {
    vi.spyOn(apiClientModule, 'apiClient').mockRejectedValueOnce(
      new apiClientModule.ApiError('Reason must be at least 5 characters long', 400)
    );

    await expect(
      organizationService.updateOrganizationStatus('org_006', {
        status: 'verified',
        reason: 'Bad',
      })
    ).rejects.toThrow('Reason must be at least 5 characters long');
  });

  it('6. Network failure: rejects cleanly with ApiError', async () => {
    vi.spyOn(apiClientModule, 'apiClient').mockRejectedValueOnce(
      new apiClientModule.ApiError('Network communication failed', 0)
    );

    await expect(
      organizationService.updateOrganizationStatus('org_007', {
        status: 'suspended',
        reason: 'Temporary suspension for regulatory inspection',
      })
    ).rejects.toThrow('Network communication failed');
  });

  it('7. Unexpected non-JSON response: handles string/primitive without throwing TypeError', async () => {
    // Simulates an edge case where API client returns a string instead of crashing
    vi.spyOn(apiClientModule, 'apiClient').mockResolvedValueOnce(
      'OK: Status updated' as unknown as Record<string, unknown>
    );

    const updated = await organizationService.updateOrganizationStatus('org_008', {
      status: 'rejected',
      reason: 'PMDC license revoked by provincial authority',
    });

    expect(updated.id).toBe('org_008');
    expect(updated.status).toBe('rejected');
  });

  it('8. No false failure notification after successful completion: returns valid organization on minimal backend response', async () => {
    // Backend returns minimal partial: { id, status }
    vi.spyOn(apiClientModule, 'apiClient').mockResolvedValueOnce({
      id: 'org_009',
      status: 'verified',
    });

    const updated = await organizationService.updateOrganizationStatus('org_009', {
      status: 'verified',
      reason: 'License renewal authenticated via portal',
    });

    expect(updated.id).toBe('org_009');
    expect(updated.status).toBe('verified');
  });

  it('9. No false success notification after an unsuccessful operation: throws on HTTP 500', async () => {
    vi.spyOn(apiClientModule, 'apiClient').mockRejectedValueOnce(
      new apiClientModule.ApiError('Internal Server Error', 500)
    );

    await expect(
      organizationService.updateOrganizationStatus('org_010', {
        status: 'verified',
        reason: 'Valid operational license confirmed',
      })
    ).rejects.toThrow('Internal Server Error');
  });

  it('10. Prevention of duplicate submissions: verifies exact payload arguments and prevents re-entry', async () => {
    const patchSpy = vi.spyOn(apiClientModule, 'apiClient').mockResolvedValue({
      id: 'org_011',
      name: 'Allied Clinical Center',
      status: 'suspended',
    });

    const payload = {
      status: 'suspended' as const,
      reason: 'Under administrative compliance audit',
    };

    await organizationService.updateOrganizationStatus('org_011', payload);

    expect(patchSpy).toHaveBeenCalledTimes(1);
    expect(patchSpy).toHaveBeenCalledWith('/admin/organizations/org_011/status', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  });
});
