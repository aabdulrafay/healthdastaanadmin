import { apiClient } from './apiClient';
import {
  IdentityReviewTask,
  ReviewTaskFilterParams,
  ResolveReviewTaskDto,
  DetectDuplicatesDto,
  MergePatientsDto,
  UndoMergeDto,
  MoveRecordDto,
  DuplicateDetectionResult,
  MergeResult,
  UndoMergeResult,
  MoveRecordResult,
  PatientMergeHistoryRecord,
  MatchReasonSignals,
  MovableClinicalRecord,
  MovableClinicalResourceType,
} from '@/types/identity';

interface BackendEnvelope<T> {
  success?: boolean;
  data: T;
  requestId?: string;
}

interface PaginatedList<T> {
  items: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

function unwrapEnvelope<T>(res: BackendEnvelope<T> | T): T {
  if (
    res &&
    typeof res === 'object' &&
    'data' in res &&
    (res as BackendEnvelope<T>).data !== undefined
  ) {
    return (res as BackendEnvelope<T>).data;
  }
  return res as T;
}

function normalizeReviewTask(raw: Record<string, unknown>): IdentityReviewTask {
  const patient = (raw.patient || raw.primaryPatient) as IdentityReviewTask['patient'];
  const candidatePatient = raw.candidatePatient as IdentityReviewTask['candidatePatient'];
  const patientId = String(raw.patientId || raw.primaryPatientId || '');
  const candidatePatientId = String(raw.candidatePatientId || '');
  const matchScore = Number(raw.matchScore || 0);

  let matchReason: MatchReasonSignals = {};
  if (typeof raw.matchReason === 'string') {
    const str = raw.matchReason.toLowerCase();
    matchReason = {
      cnicMatch: str.includes('cnic') && !str.includes('conflict'),
      phoneMatch: str.includes('phone'),
      passportMatch: str.includes('passport'),
      demographicMatch: str.includes('demographic'),
      cnicConflict: str.includes('conflict'),
      raw: raw.matchReason,
    };
  } else if (raw.matchReason && typeof raw.matchReason === 'object') {
    matchReason = raw.matchReason as MatchReasonSignals;
  }

  return {
    ...raw,
    id: String(raw.id),
    patientId,
    primaryPatientId: patientId,
    candidatePatientId,
    patient,
    primaryPatient: patient,
    candidatePatient,
    matchScore,
    matchReason,
    status: raw.status as IdentityReviewTask['status'],
    resolvedAt: (raw.resolvedAt as string | null) ?? null,
    resolvedByUserId: (raw.resolvedByUserId as string | null) ?? null,
    reason: (raw.reason as string | null) || (raw.resolutionNotes as string | null) || null,
    resolutionNotes:
      (raw.resolutionNotes as string | null) || (raw.reason as string | null) || null,
    createdAt: String(raw.createdAt || new Date().toISOString()),
  };
}

export const identityService = {
  /**
   * List paginated identity review tasks with optional filters
   */
  async listReviewTasks(
    params: ReviewTaskFilterParams = {}
  ): Promise<{ tasks: IdentityReviewTask[]; total: number; totalPages: number }> {
    const query = new URLSearchParams();
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));
    if (params.status && params.status !== 'all') query.set('status', params.status);
    if (params.patientId && params.patientId.trim())
      query.set('patientId', params.patientId.trim());

    const qs = query.toString();
    const endpoint = `/identity/review-tasks${qs ? `?${qs}` : ''}`;
    const rawRes = await apiClient<
      | BackendEnvelope<PaginatedList<Record<string, unknown>>>
      | PaginatedList<Record<string, unknown>>
    >(endpoint);
    const data = unwrapEnvelope(rawRes);

    const rawItems = Array.isArray(data?.items) ? data.items : [];
    const items = rawItems.map(normalizeReviewTask);
    const meta = data?.meta ?? {
      page: params.page || 1,
      limit: params.limit || 20,
      total: items.length,
      totalPages: 1,
    };

    return {
      tasks: items,
      total: meta.total,
      totalPages: meta.totalPages || 1,
    };
  },

  /**
   * Get single review task details with candidate profiles and identifiers
   */
  async getReviewTaskById(id: string): Promise<IdentityReviewTask> {
    const rawRes = await apiClient<
      BackendEnvelope<Record<string, unknown>> | Record<string, unknown>
    >(`/identity/review-tasks/${id}`);
    const data = unwrapEnvelope(rawRes);
    return normalizeReviewTask(data);
  },

  /**
   * Resolve an identity review task (confirmed_same triggers merge)
   */
  async resolveReviewTask(
    id: string,
    dto: ResolveReviewTaskDto
  ): Promise<{ task: IdentityReviewTask; mergeResult?: MergeResult }> {
    const rawRes = await apiClient<
      | BackendEnvelope<{ task: Record<string, unknown>; mergeResult?: MergeResult }>
      | { task: Record<string, unknown>; mergeResult?: MergeResult }
    >(`/identity/review-tasks/${id}/resolve`, {
      method: 'POST',
      body: JSON.stringify({
        resolution: dto.resolution,
        reason: (dto.reason || dto.resolutionNotes || '').trim() || undefined,
      }),
    });
    const data = unwrapEnvelope(rawRes);
    return {
      ...data,
      task: data.task ? normalizeReviewTask(data.task) : (data as unknown as IdentityReviewTask),
    };
  },

  /**
   * Trigger duplicate detection engine across all active patients or a specific patient
   */
  async detectDuplicates(dto?: DetectDuplicatesDto): Promise<DuplicateDetectionResult> {
    const bodyPayload = dto?.patientId?.trim() ? { patientId: dto.patientId.trim() } : {};
    const rawRes = await apiClient<
      BackendEnvelope<DuplicateDetectionResult> | DuplicateDetectionResult
    >('/identity/detect-duplicates', {
      method: 'POST',
      body: JSON.stringify(bodyPayload),
    });
    return unwrapEnvelope(rawRes);
  },

  /**
   * Merge source patient into target patient
   */
  async mergePatients(dto: MergePatientsDto): Promise<MergeResult> {
    const rawRes = await apiClient<BackendEnvelope<MergeResult> | MergeResult>('/identity/merge', {
      method: 'POST',
      body: JSON.stringify({
        sourcePatientId: dto.sourcePatientId.trim(),
        targetPatientId: dto.targetPatientId.trim(),
        reason: dto.reason.trim(),
        ...(dto.reviewTaskId ? { reviewTaskId: dto.reviewTaskId.trim() } : {}),
      }),
    });
    return unwrapEnvelope(rawRes);
  },

  /**
   * Undo a previously executed merge using the immutable merge history snapshot
   */
  async undoMerge(historyId: string, dto: UndoMergeDto): Promise<UndoMergeResult> {
    const rawRes = await apiClient<BackendEnvelope<UndoMergeResult> | UndoMergeResult>(
      `/identity/merge/${historyId}/undo`,
      {
        method: 'POST',
        body: JSON.stringify({
          reason: dto.reason.trim(),
        }),
      }
    );
    return unwrapEnvelope(rawRes);
  },

  /**
   * Fetch existing movable clinical records for a patient for selection during record reassignment
   */
  async getPatientRecords(
    patientId: string,
    resourceType?: MovableClinicalResourceType
  ): Promise<{
    patientId: string;
    patientName: string;
    totalRecords: number;
    records: MovableClinicalRecord[];
  }> {
    const query = resourceType ? `?resourceType=${encodeURIComponent(resourceType)}` : '';
    const rawRes = await apiClient<
      | BackendEnvelope<{
          patientId: string;
          patientName: string;
          totalRecords: number;
          records: MovableClinicalRecord[];
        }>
      | {
          patientId: string;
          patientName: string;
          totalRecords: number;
          records: MovableClinicalRecord[];
        }
    >(`/identity/patients/${patientId.trim()}/records${query}`);
    const data = unwrapEnvelope(rawRes);
    return {
      patientId: data?.patientId || patientId,
      patientName: data?.patientName || '',
      totalRecords: data?.totalRecords ?? (Array.isArray(data?.records) ? data.records.length : 0),
      records: Array.isArray(data?.records) ? data.records : [],
    };
  },

  /**
   * Reassign an incorrectly linked clinical record to the correct patient identity
   */
  async moveRecord(dto: MoveRecordDto): Promise<MoveRecordResult> {
    const rawRes = await apiClient<BackendEnvelope<MoveRecordResult> | MoveRecordResult>(
      '/identity/move-record',
      {
        method: 'POST',
        body: JSON.stringify({
          sourcePatientId: dto.sourcePatientId.trim(),
          targetPatientId: dto.targetPatientId.trim(),
          resourceType: dto.resourceType,
          recordId: dto.recordId.trim(),
          reason: dto.reason.trim(),
        }),
      }
    );
    return unwrapEnvelope(rawRes);
  },

  /**
   * Retrieve immutable merge/move/undo history for a patient
   */
  async getMergeHistory(
    patientId: string,
    params: { page?: number; limit?: number } = {}
  ): Promise<{ items: PatientMergeHistoryRecord[]; total: number; totalPages: number }> {
    const query = new URLSearchParams();
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));

    const qs = query.toString();
    const endpoint = `/identity/patients/${patientId.trim()}/merge-history${qs ? `?${qs}` : ''}`;
    const rawRes = await apiClient<
      | BackendEnvelope<PaginatedList<PatientMergeHistoryRecord>>
      | PaginatedList<PatientMergeHistoryRecord>
    >(endpoint);
    const data = unwrapEnvelope(rawRes);

    const items = Array.isArray(data?.items) ? data.items : [];
    const meta = data?.meta ?? {
      page: params.page || 1,
      limit: params.limit || 20,
      total: items.length,
      totalPages: 1,
    };

    return {
      items,
      total: meta.total,
      totalPages: meta.totalPages || 1,
    };
  },
};
