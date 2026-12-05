export type ReviewTaskStatus = 'open' | 'confirmed_same' | 'confirmed_different' | 'dismissed';

export type ResolutionType = 'confirmed_same' | 'confirmed_different' | 'dismissed';

export type MergeAction = 'merge' | 'undo' | 'move';

export type MovableClinicalResourceType =
  | 'encounter'
  | 'observation'
  | 'condition'
  | 'medication_request'
  | 'medication_statement'
  | 'allergy_intolerance'
  | 'document_reference'
  | 'appointment'
  | 'care_plan'
  | 'immunization'
  | 'procedure';

export interface MovableClinicalRecord {
  id: string;
  resourceType: MovableClinicalResourceType;
  display: string;
  date: string | null;
  status: string | null;
}

export interface PatientIdentifier {
  id: string;
  idType: string;
  system?: string;
  value: string;
  isVerified?: boolean;
}

export interface PatientProfile {
  id: string;
  givenName: string;
  familyName?: string;
  birthDate?: string;
  gender?: string;
  userId?: string | null;
  identifiers?: PatientIdentifier[];
  updatedAt?: string;
  createdAt?: string;
}

export interface MatchReasonSignals {
  cnicMatch?: boolean;
  passportMatch?: boolean;
  phoneMatch?: boolean;
  demographicMatch?: boolean;
  cnicConflict?: boolean;
  signals?: string[];
  raw?: string;
  [key: string]: unknown;
}

export interface IdentityReviewTask {
  id: string;
  patientId?: string;
  primaryPatientId?: string; // Canonical alias for patientId
  candidatePatientId: string;
  matchScore: number;
  matchReason: MatchReasonSignals | string;
  status: ReviewTaskStatus;
  resolvedAt?: string | null;
  resolvedByUserId?: string | null;
  reason?: string | null;
  resolutionNotes?: string | null; // Canonical alias for reason
  createdAt: string;
  patient?: PatientProfile;
  primaryPatient?: PatientProfile; // Canonical alias for patient
  candidatePatient?: PatientProfile;
}

export interface PatientMergeHistoryRecord {
  id: string;
  patientId: string;
  otherPatientId?: string | null;
  action: MergeAction;
  recordRef?: string | null;
  reason: string;
  doneByUserId: string;
  createdAt: string;
  snapshot?: Record<string, unknown>;
}

export interface ReviewTaskFilterParams {
  page?: number;
  limit?: number;
  status?: ReviewTaskStatus | 'all';
  patientId?: string;
}

export interface ResolveReviewTaskDto {
  resolution: ResolutionType;
  reason?: string;
  resolutionNotes?: string;
}

export interface DetectDuplicatesDto {
  patientId?: string;
}

export interface MergePatientsDto {
  sourcePatientId: string;
  targetPatientId: string;
  reason: string;
  reviewTaskId?: string;
}

export interface UndoMergeDto {
  reason: string;
}

export interface MoveRecordDto {
  sourcePatientId: string;
  targetPatientId: string;
  resourceType: MovableClinicalResourceType;
  recordId: string;
  reason: string;
}

export interface DuplicateDetectionResult {
  message: string;
  tasksCreated: number;
  tasksSkipped: number;
}

export interface MergeResult {
  historyId: string;
  sourcePatientId: string;
  targetPatientId: string;
  message?: string;
}

export interface UndoMergeResult {
  undoHistoryId: string;
  originalHistoryId: string;
  message?: string;
}

export interface MoveRecordResult {
  historyId: string;
  message: string;
  sourcePatientId: string;
  targetPatientId: string;
  resourceType: MovableClinicalResourceType;
  recordId: string;
  childRecordsMoved?: Record<string, string[]>;
}
