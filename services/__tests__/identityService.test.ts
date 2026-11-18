import { describe, it, expect, beforeEach, vi } from 'vitest';
import { identityService } from '../identityService';
import * as apiClientModule from '../apiClient';

describe('identityService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('listReviewTasks calls /identity/review-tasks with correct query params and unwraps meta', async () => {
    let capturedEndpoint = '';

    vi.spyOn(apiClientModule, 'apiClient').mockImplementation(async (endpoint) => {
      capturedEndpoint = endpoint;
      return {
        success: true,
        data: {
          items: [
            {
              id: 'task-1',
              primaryPatientId: 'pat-1',
              candidatePatientId: 'pat-2',
              matchScore: 85,
              matchReason: { cnicMatch: true, phoneMatch: true },
              status: 'open',
              createdAt: '2026-11-18T10:00:00Z',
              primaryPatient: { id: 'pat-1', givenName: 'Ahmed', familyName: 'Khan' },
              candidatePatient: { id: 'pat-2', givenName: 'Ahmad', familyName: 'Khan' },
            },
          ],
          meta: {
            page: 2,
            limit: 10,
            total: 25,
            totalPages: 3,
          },
        },
      };
    });

    const res = await identityService.listReviewTasks({
      page: 2,
      limit: 10,
      status: 'open',
      patientId: 'pat-1',
    });

    expect(capturedEndpoint).toContain('/identity/review-tasks');
    expect(capturedEndpoint).toContain('page=2');
    expect(capturedEndpoint).toContain('limit=10');
    expect(capturedEndpoint).toContain('status=open');
    expect(capturedEndpoint).toContain('patientId=pat-1');

    expect(res.tasks).toHaveLength(1);
    expect(res.tasks[0].id).toBe('task-1');
    expect(res.total).toBe(25);
    expect(res.totalPages).toBe(3);
  });

  it('getReviewTaskById fetches a single task detail and candidate profiles', async () => {
    vi.spyOn(apiClientModule, 'apiClient').mockResolvedValueOnce({
      success: true,
      data: {
        id: 'task-99',
        primaryPatientId: 'pat-10',
        candidatePatientId: 'pat-20',
        matchScore: 75,
        matchReason: { cnicMatch: true },
        status: 'open',
        createdAt: '2026-11-18T10:00:00Z',
      },
    });

    const task = await identityService.getReviewTaskById('task-99');
    expect(task.id).toBe('task-99');
    expect(task.matchScore).toBe(75);
  });

  it('resolveReviewTask sends resolution and optional notes', async () => {
    let capturedBody = '';

    vi.spyOn(apiClientModule, 'apiClient').mockImplementation(async (endpoint, options) => {
      if (endpoint === '/identity/review-tasks/task-99/resolve' && options?.method === 'POST') {
        capturedBody = options.body as string;
        return {
          success: true,
          data: {
            task: { id: 'task-99', status: 'confirmed_different' },
          },
        };
      }
      return {};
    });

    const res = await identityService.resolveReviewTask('task-99', {
      resolution: 'confirmed_different',
      reason: 'Verified different national identity documents physically',
    });

    const parsed = JSON.parse(capturedBody);
    expect(parsed.resolution).toBe('confirmed_different');
    expect(parsed.reason).toBe('Verified different national identity documents physically');
    expect(res.task.status).toBe('confirmed_different');
  });

  it('detectDuplicates sends empty body for global scan or patientId for scoped scan', async () => {
    let capturedBody = '';

    vi.spyOn(apiClientModule, 'apiClient').mockImplementation(async (endpoint, options) => {
      capturedBody = options?.body as string;
      return {
        success: true,
        data: {
          message: 'Detection complete',
          tasksCreated: 4,
          tasksSkipped: 2,
        },
      };
    });

    // Scoped scan
    const res1 = await identityService.detectDuplicates({ patientId: 'pat-123' });
    expect(JSON.parse(capturedBody)).toEqual({ patientId: 'pat-123' });
    expect(res1.tasksCreated).toBe(4);

    // Global scan
    await identityService.detectDuplicates();
    expect(JSON.parse(capturedBody)).toEqual({});
  });

  it('mergePatients sends sourcePatientId, targetPatientId, and clinical reason', async () => {
    let capturedBody = '';

    vi.spyOn(apiClientModule, 'apiClient').mockImplementation(async (endpoint, options) => {
      if (endpoint === '/identity/merge' && options?.method === 'POST') {
        capturedBody = options.body as string;
        return {
          success: true,
          data: {
            historyId: 'merge-hist-01',
            sourcePatientId: 'src-pat',
            targetPatientId: 'tgt-pat',
            message: 'Patients successfully merged',
          },
        };
      }
      return {};
    });

    const res = await identityService.mergePatients({
      sourcePatientId: 'src-pat',
      targetPatientId: 'tgt-pat',
      reason: 'Confirmed dual registration at hospital clinic',
    });

    const parsed = JSON.parse(capturedBody);
    expect(parsed.sourcePatientId).toBe('src-pat');
    expect(parsed.targetPatientId).toBe('tgt-pat');
    expect(parsed.reason).toBe('Confirmed dual registration at hospital clinic');
    expect(res.historyId).toBe('merge-hist-01');
  });

  it('undoMerge sends reason to /identity/merge/:historyId/undo', async () => {
    let capturedBody = '';

    vi.spyOn(apiClientModule, 'apiClient').mockImplementation(async (endpoint, options) => {
      if (endpoint === '/identity/merge/hist-123/undo' && options?.method === 'POST') {
        capturedBody = options.body as string;
        return {
          success: true,
          data: {
            undoHistoryId: 'undo-hist-99',
            originalHistoryId: 'hist-123',
            message: 'Patient merge successfully reversed',
          },
        };
      }
      return {};
    });

    const res = await identityService.undoMerge('hist-123', {
      reason: 'Reversal requested after medical record review',
    });

    const parsed = JSON.parse(capturedBody);
    expect(parsed.reason).toBe('Reversal requested after medical record review');
    expect(res.undoHistoryId).toBe('undo-hist-99');
  });

  it('moveRecord sends resourceType, recordId, and reason', async () => {
    let capturedBody = '';

    vi.spyOn(apiClientModule, 'apiClient').mockImplementation(async (endpoint, options) => {
      if (endpoint === '/identity/move-record' && options?.method === 'POST') {
        capturedBody = options.body as string;
        return {
          success: true,
          data: {
            historyId: 'move-hist-01',
            message: 'Clinical record successfully moved',
            sourcePatientId: 'src-1',
            targetPatientId: 'tgt-2',
            resourceType: 'encounter',
            recordId: 'enc-100',
          },
        };
      }
      return {};
    });

    const res = await identityService.moveRecord({
      sourcePatientId: 'src-1',
      targetPatientId: 'tgt-2',
      resourceType: 'encounter',
      recordId: 'enc-100',
      reason: 'Emergency encounter assigned to wrong profile at intake',
    });

    const parsed = JSON.parse(capturedBody);
    expect(parsed.resourceType).toBe('encounter');
    expect(parsed.recordId).toBe('enc-100');
    expect(res.historyId).toBe('move-hist-01');
  });

  it('getMergeHistory retrieves paginated patient merge history', async () => {
    let capturedEndpoint = '';

    vi.spyOn(apiClientModule, 'apiClient').mockImplementation(async (endpoint) => {
      capturedEndpoint = endpoint;
      return {
        success: true,
        data: {
          items: [
            {
              id: 'hist-1',
              patientId: 'pat-xyz',
              action: 'merge',
              reason: 'Initial merge',
              doneByUserId: 'adm-01',
              createdAt: '2026-11-18T10:00:00Z',
            },
          ],
          meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
        },
      };
    });

    const res = await identityService.getMergeHistory('pat-xyz', { page: 1, limit: 10 });
    expect(capturedEndpoint).toContain('/identity/patients/pat-xyz/merge-history');
    expect(res.items).toHaveLength(1);
    expect(res.items[0].action).toBe('merge');
    expect(res.total).toBe(1);
  });
});
