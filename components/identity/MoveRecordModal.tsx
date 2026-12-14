'use client';

import React, { useState, useEffect } from 'react';
import { formatSimpleDate } from '@/lib/utils';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { identityService } from '@/services/identityService';
import { MovableClinicalResourceType, MovableClinicalRecord } from '@/types/identity';
import { useToast } from '@/hooks/useToast';
import { getErrorReferenceLabel, getUserFacingErrorMessage } from '@/lib/errorMessage';
import { FolderSync, Layers, FileText, AlertCircle, Loader2, CheckCircle2 } from 'lucide-react';
import { PatientSearchSelect } from './PatientSearchSelect';
import { User } from '@/types/user';

interface MoveRecordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialSourcePatientId?: string;
}

const RESOURCE_TYPE_OPTIONS: {
  label: string;
  value: MovableClinicalResourceType;
  description: string;
}[] = [
  {
    label: 'Encounter (Visits / Admissions)',
    value: 'encounter',
    description: 'Cascades to attached observations, conditions, and prescriptions',
  },
  {
    label: 'Observation (Labs / Vitals)',
    value: 'observation',
    description: 'Individual diagnostic measurement or vital sign',
  },
  {
    label: 'Condition (Diagnoses / Health Problems)',
    value: 'condition',
    description: 'Diagnosed clinical problem or health issue',
  },
  {
    label: 'Medication Request (Prescriptions)',
    value: 'medication_request',
    description: 'Provider order for medication',
  },
  {
    label: 'Medication Statement (Patient Reported)',
    value: 'medication_statement',
    description: 'Record of medication being taken',
  },
  {
    label: 'Allergy Intolerance',
    value: 'allergy_intolerance',
    description: 'Adverse reaction or allergy risk',
  },
  {
    label: 'Document Reference (Clinical Reports / PDFs)',
    value: 'document_reference',
    description: 'Attached medical report or scan',
  },
  { label: 'Appointment', value: 'appointment', description: 'Scheduled patient booking' },
  {
    label: 'Care Plan (Longitudinal Care / Goals)',
    value: 'care_plan',
    description: 'Longitudinal therapeutic and mental wellness care plan',
  },
  { label: 'Immunization', value: 'immunization', description: 'Administered vaccine record' },
  {
    label: 'Procedure',
    value: 'procedure',
    description: 'Surgical or diagnostic procedure performed',
  },
];

export function MoveRecordModal({
  isOpen,
  onClose,
  onSuccess,
  initialSourcePatientId = '',
}: MoveRecordModalProps) {
  const { success, error: toastError } = useToast();

  const [sourcePatientId, setSourcePatientId] = useState(initialSourcePatientId);
  const [targetPatientId, setTargetPatientId] = useState('');
  const [sourcePatient, setSourcePatient] = useState<User | null>(null);
  const [targetPatient, setTargetPatient] = useState<User | null>(null);
  const [resourceType, setResourceType] = useState<MovableClinicalResourceType>('encounter');
  const [recordId, setRecordId] = useState('');
  const [reason, setReason] = useState('');
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Actual clinical record retrieval state
  const [availableRecords, setAvailableRecords] = useState<MovableClinicalRecord[]>([]);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<MovableClinicalRecord | null>(null);
  const [manualEntry, setManualEntry] = useState(false);

  useEffect(() => {
    if (!sourcePatientId || sourcePatientId.trim().length < 10) {
      setAvailableRecords([]);
      setSelectedRecord(null);
      setRecordId('');
      return;
    }

    let isMounted = true;
    setLoadingRecords(true);

    identityService
      .getPatientRecords(sourcePatientId.trim(), resourceType)
      .then((res) => {
        if (!isMounted) return;
        setAvailableRecords(res.records || []);
        setSelectedRecord(null);
        setRecordId('');
      })
      .catch(() => {
        if (!isMounted) return;
        setAvailableRecords([]);
        setSelectedRecord(null);
        setRecordId('');
      })
      .finally(() => {
        if (isMounted) setLoadingRecords(false);
      });

    return () => {
      isMounted = false;
    };
  }, [sourcePatientId, resourceType]);

  const handleValidateAndPrompt = () => {
    setFormError('');
    if (!sourcePatientId.trim()) {
      setFormError('Source Patient ID is required.');
      return;
    }
    if (!targetPatientId.trim()) {
      setFormError('Target Patient ID is required.');
      return;
    }
    if (sourcePatientId.trim() === targetPatientId.trim()) {
      setFormError('Source and Target patients must be different.');
      return;
    }
    if (!recordId.trim()) {
      setFormError('Please select or specify a Clinical Record to reassign.');
      return;
    }
    if (!reason.trim() || reason.trim().length < 5) {
      setFormError('A clinical justification of at least 5 characters is required.');
      return;
    }

    setIsConfirmOpen(true);
  };

  const handleExecuteMove = async () => {
    setIsSubmitting(true);
    try {
      await identityService.moveRecord({
        sourcePatientId: sourcePatientId.trim(),
        targetPatientId: targetPatientId.trim(),
        resourceType,
        recordId: recordId.trim(),
        reason: reason.trim(),
      });

      success('Clinical Record Reassigned', 'The record was transferred to the selected patient.');
      setIsConfirmOpen(false);
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const ref = getErrorReferenceLabel(err);
      const msg = getUserFacingErrorMessage(err, 'Failed to reassign clinical record');
      toastError('Reassignment Error', ref ? `${msg} (${ref})` : msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedTypeConfig = RESOURCE_TYPE_OPTIONS.find((opt) => opt.value === resourceType);

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Move Mislinked Clinical Record"
        subtitle="Correct errors where a lab report, encounter, or prescription was filed under the wrong patient"
        maxWidth="2xl"
        footer={
          <div className="flex items-center justify-between w-full">
            <span className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary">
              Logged to immutable audit history
            </span>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={onClose} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleValidateAndPrompt}
                disabled={isSubmitting}
                leftIcon={<FolderSync className="w-4 h-4 text-hd-secondary" />}
              >
                Proceed to Reassignment
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="rounded-2xl p-4 bg-hd-success-background/60 dark:bg-hd-success-background/20 border border-hd-success dark:border-hd-success text-hd-caption text-hd-success dark:text-hd-success space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-hd-success dark:text-hd-success">
              <Layers className="w-4 h-4 text-hd-secondary" />
              Encounter Relinking Cascade Rule
            </div>
            <p className="leading-relaxed">
              When moving an <strong>Encounter</strong>, all child records created during that
              clinical visit (including observations, diagnoses, prescriptions, and document
              references) will automatically cascade and be reassigned to the target patient to
              maintain FHIR clinical integrity.
            </p>
          </div>

          {formError && (
            <div className="p-3 rounded-xl bg-hd-danger-background dark:bg-hd-danger-background/40 border border-hd-danger dark:border-hd-danger text-hd-caption text-hd-danger dark:text-hd-danger flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <PatientSearchSelect
              label="Source Patient Record (Current Owner)"
              placeholder="Search by Name, Phone, CNIC, or Record ID"
              value={sourcePatientId}
              onChange={(id, patient) => {
                setSourcePatientId(id);
                setSourcePatient(patient || null);
              }}
              required
              variant="source"
              helperText="Current patient record from which data will be moved."
            />
            <PatientSearchSelect
              label="Target Patient Record (Correct Recipient)"
              placeholder="Search by Name, Phone, CNIC, or Record ID"
              value={targetPatientId}
              onChange={(id, patient) => {
                setTargetPatientId(id);
                setTargetPatient(patient || null);
              }}
              required
              variant="target"
              helperText="Verified recipient patient record."
            />
          </div>

          <div className="space-y-2">
            <label className="text-hd-caption font-semibold text-hd-text-secondary dark:text-hd-text-secondary">
              Clinical Resource Type
            </label>
            <Select
              value={resourceType}
              onChange={(e) => setResourceType(e.target.value as MovableClinicalResourceType)}
              options={RESOURCE_TYPE_OPTIONS.map((opt) => ({
                label: opt.label,
                value: opt.value,
              }))}
            />
            {selectedTypeConfig && (
              <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary italic">
                {selectedTypeConfig.description}
              </p>
            )}
          </div>

          {/* Clinical Record Selection */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="clinical-record-select"
                className="text-hd-caption font-semibold text-hd-text-secondary dark:text-hd-text-secondary flex items-center gap-1.5"
              >
                <span>Select Existing Clinical Record</span>
                <span className="text-hd-danger">*</span>
              </label>
              <button
                type="button"
                onClick={() => setManualEntry(!manualEntry)}
                className="text-hd-caption font-medium text-hd-secondary hover:underline"
              >
                {manualEntry ? 'Select from verified records' : 'Enter Record ID manually'}
              </button>
            </div>

            {loadingRecords ? (
              <div className="flex items-center gap-2 p-3 rounded-xl border border-hd-border dark:border-hd-border bg-hd-surface-muted dark:bg-hd-surface-muted/40 text-hd-caption text-hd-text-secondary">
                <Loader2 className="w-4 h-4 animate-spin text-hd-secondary" />
                <span>Retrieving verified clinical records for source patient...</span>
              </div>
            ) : manualEntry ? (
              <Input
                id="clinical-record-select"
                label="Clinical Record Identifier (Record ID)"
                placeholder="e.g. 550e8400-e29b-41d4-a716-446655440099"
                value={recordId}
                onChange={(e) => {
                  setRecordId(e.target.value);
                  setSelectedRecord(null);
                }}
                required
              />
            ) : availableRecords.length > 0 ? (
              <div className="space-y-2">
                <Select
                  id="clinical-record-select"
                  value={recordId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setRecordId(id);
                    const match = availableRecords.find((r) => r.id === id) || null;
                    setSelectedRecord(match);
                  }}
                  options={[
                    { label: '-- Select a verified record to move --', value: '' },
                    ...availableRecords.map((r) => ({
                      label: `${r.display} ${r.date ? `(${formatSimpleDate(r.date)})` : ''} [${r.status || 'recorded'}]`,
                      value: r.id,
                    })),
                  ]}
                />

                {selectedRecord && (
                  <div className="p-3 rounded-xl border border-hd-success dark:border-hd-success bg-hd-success-background/70 dark:bg-hd-success-background/20 text-hd-caption text-hd-success dark:text-hd-success flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-hd-success dark:text-hd-success shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <div className="font-semibold text-hd-success dark:text-hd-success">
                        {selectedRecord.display}
                      </div>
                      <div className="text-hd-caption text-hd-success dark:text-hd-success font-mono">
                        Record ID: {selectedRecord.id}
                      </div>
                      <div className="text-hd-caption text-hd-success dark:text-hd-success">
                        Ownership verified: Currently assigned to patient{' '}
                        {sourcePatient?.fullName || sourcePatientId}
                        {selectedRecord.date && ` • Date: ${formatSimpleDate(selectedRecord.date)}`}
                        {selectedRecord.status && ` • Status: ${selectedRecord.status}`}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : sourcePatientId ? (
              <div className="p-3 rounded-xl border border-hd-warning dark:border-hd-warning bg-hd-warning-background/80 dark:bg-hd-warning-background/30 text-hd-caption text-hd-warning dark:text-hd-warning flex items-center justify-between">
                <span>
                  No existing {selectedTypeConfig?.label || resourceType} records found for this
                  patient.
                </span>
                <button
                  type="button"
                  onClick={() => setManualEntry(true)}
                  className="font-semibold text-hd-secondary underline ml-2"
                >
                  Enter Record ID directly
                </button>
              </div>
            ) : (
              <div className="p-3 rounded-xl border border-hd-border dark:border-hd-border bg-hd-surface-muted dark:bg-hd-surface-muted/30 text-hd-caption text-hd-text-secondary italic">
                Select a source patient above to retrieve their existing clinical records.
              </div>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-hd-caption font-semibold text-hd-text-secondary dark:text-hd-text-secondary flex items-center gap-1">
              <FileText className="w-3.5 h-3.5 text-hd-secondary" />
              Clinical Justification & Error Origin <span className="text-hd-danger">*</span>
            </label>
            <textarea
              className="w-full px-3.5 py-2.5 rounded-xl text-hd-body-small border border-hd-border dark:border-hd-border bg-hd-surface dark:bg-hd-surface text-hd-text-primary dark:text-hd-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hd-focus-ring focus:border-hd-secondary"
              rows={3}
              placeholder="e.g. Blood panel erroneously filed under patient's brother during emergency ward intake. Confirmed with attending physician..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={handleExecuteMove}
        title="Confirm Clinical Record Reassignment"
        description={`You are about to transfer the clinical ${selectedTypeConfig?.label || resourceType} (${selectedRecord?.display ? `"${selectedRecord.display}" [${recordId}]` : recordId}${selectedRecord?.date ? `, dated ${formatSimpleDate(selectedRecord.date)}` : ''}) from source patient ${sourcePatient?.fullName || sourcePatientId} to target recipient ${targetPatient?.fullName || targetPatientId}. This change will be permanently recorded in the Master Patient Index audit ledger. Proceed?`}
        confirmLabel="Execute Reassignment"
        type="warning"
        requireReason={false}
        isLoading={isSubmitting}
      />
    </>
  );
}
