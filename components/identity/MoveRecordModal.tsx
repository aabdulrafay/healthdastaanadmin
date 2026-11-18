'use client';

import React, { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { identityService } from '@/services/identityService';
import { MovableClinicalResourceType } from '@/types/identity';
import { useToast } from '@/hooks/useToast';
import { FolderSync, Layers, FileText, AlertCircle } from 'lucide-react';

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
  const [resourceType, setResourceType] = useState<MovableClinicalResourceType>('encounter');
  const [recordId, setRecordId] = useState('');
  const [reason, setReason] = useState('');
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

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
      setFormError('Clinical Record ID is required.');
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
      const res = await identityService.moveRecord({
        sourcePatientId: sourcePatientId.trim(),
        targetPatientId: targetPatientId.trim(),
        resourceType,
        recordId: recordId.trim(),
        reason: reason.trim(),
      });

      success(
        'Clinical Record Reassigned',
        res.message || `Successfully transferred ${resourceType} to patient ${targetPatientId}`
      );
      setIsConfirmOpen(false);
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to reassign clinical record';
      toastError('Reassignment Error', msg);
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
            <span className="text-xs text-slate-500 dark:text-slate-400">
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
                leftIcon={<FolderSync className="w-4 h-4 text-[#0ED2B0]" />}
              >
                Proceed to Reassignment
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="rounded-2xl p-4 bg-teal-50/60 dark:bg-teal-950/20 border border-teal-200 dark:border-teal-800 text-xs text-teal-800 dark:text-teal-200 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-teal-900 dark:text-teal-100">
              <Layers className="w-4 h-4 text-[#00A896]" />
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
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Input
              label="Source Patient Record UUID (Current Owner)"
              placeholder="e.g. 550e8400-e29b-41d4-a716-446655440001"
              value={sourcePatientId}
              onChange={(e) => setSourcePatientId(e.target.value)}
              required
            />
            <Input
              label="Target Patient Record UUID (Correct Recipient)"
              placeholder="e.g. 550e8400-e29b-41d4-a716-446655440002"
              value={targetPatientId}
              onChange={(e) => setTargetPatientId(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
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
              <p className="text-[11px] text-slate-500 dark:text-slate-400 italic">
                {selectedTypeConfig.description}
              </p>
            )}
          </div>

          <Input
            label="Clinical Record UUID (Record ID)"
            placeholder="e.g. 550e8400-e29b-41d4-a716-446655440099"
            value={recordId}
            onChange={(e) => setRecordId(e.target.value)}
            required
          />

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
              <FileText className="w-3.5 h-3.5 text-[#00A896]" />
              Clinical Justification & Error Origin <span className="text-red-500">*</span>
            </label>
            <textarea
              className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111C2A] text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-4 focus:ring-[#00A896]/15 focus:border-[#00A896]"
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
        description={`You are about to transfer the clinical ${resourceType} (${recordId}) from patient ${sourcePatientId} to patient ${targetPatientId}. This change will be permanently recorded in the Master Patient Index audit ledger. Proceed?`}
        confirmLabel="Execute Reassignment"
        type="warning"
        requireReason={false}
        isLoading={isSubmitting}
      />
    </>
  );
}
