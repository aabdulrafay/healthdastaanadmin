'use client';

import React, { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { identityService } from '@/services/identityService';
import { useToast } from '@/hooks/useToast';
import { GitMerge, ArrowRightLeft, ShieldCheck, AlertCircle, FileText } from 'lucide-react';
import { PatientSearchSelect } from './PatientSearchSelect';
import { User } from '@/types/user';

interface MergePatientsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialSourceId?: string;
  initialTargetId?: string;
}

export function MergePatientsModal({
  isOpen,
  onClose,
  onSuccess,
  initialSourceId = '',
  initialTargetId = '',
}: MergePatientsModalProps) {
  const { success, error: toastError } = useToast();

  const [sourcePatientId, setSourcePatientId] = useState(initialSourceId);
  const [targetPatientId, setTargetPatientId] = useState(initialTargetId);
  const [sourcePatient, setSourcePatient] = useState<User | null>(null);
  const [targetPatient, setTargetPatient] = useState<User | null>(null);
  const [mergeReason, setMergeReason] = useState('');
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const handleSwap = () => {
    const tempId = sourcePatientId;
    const tempPatient = sourcePatient;
    setSourcePatientId(targetPatientId);
    setSourcePatient(targetPatient);
    setTargetPatientId(tempId);
    setTargetPatient(tempPatient);
  };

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
      setFormError('Cannot merge a patient record into itself.');
      return;
    }
    if (!mergeReason.trim() || mergeReason.trim().length < 5) {
      setFormError('A detailed clinical merge reason of at least 5 characters is required.');
      return;
    }

    setIsConfirmOpen(true);
  };

  const handleExecuteMerge = async () => {
    setIsSubmitting(true);
    try {
      const res = await identityService.mergePatients({
        sourcePatientId: sourcePatientId.trim(),
        targetPatientId: targetPatientId.trim(),
        reason: mergeReason.trim(),
      });

      success(
        'Patient Merge Successful',
        `Source record merged into target profile. History ID: ${res.historyId}`
      );
      setIsConfirmOpen(false);
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to execute patient merge';
      toastError('Merge Conflict / Error', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Patient Record Merge Tool"
        subtitle="Safely consolidate duplicate patient profiles with transactional integrity and audit snapshots"
        maxWidth="2xl"
        footer={
          <div className="flex items-center justify-between w-full">
            <span className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary">
              Protected by Authorized Healthcare Data Governance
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
                leftIcon={<GitMerge className="w-4 h-4 text-hd-secondary" />}
              >
                Proceed to Confirmation
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-5">
          <div className="rounded-2xl p-4 bg-gradient-to-r from-hd-primary/5 via-hd-secondary/10 to-hd-info/5 dark:from-hd-primary/40 dark:via-hd-secondary/20 dark:to-hd-info/30 border border-hd-secondary/20 text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary space-y-2">
            <div className="flex items-center gap-2 font-bold text-hd-body-small text-hd-primary dark:text-hd-primary-foreground">
              <ShieldCheck className="w-4.5 h-4.5 text-hd-secondary" />
              Master Patient Index Consolidation Rules
            </div>
            <ul className="list-disc list-inside space-y-1 text-hd-text-secondary dark:text-hd-text-secondary">
              <li>
                <strong>Primary Patient (Target)</strong>: Retains active clinical identity and
                receives all medical visits, diagnostic results, medication orders, and authorized
                identifiers from the duplicate record.
              </li>
              <li>
                <strong>Merged Patient (Source)</strong>: Marked as merged and retired from the
                active registry (safely preserved). Future clinical inquiries automatically route to
                the surviving record.
              </li>
              <li>
                <strong>Dual Active Account Safeguard</strong>: Merges between two independently
                registered portal accounts are restricted to prevent login conflicts and preserve
                patient consent boundaries.
              </li>
              <li>
                <strong>Full Audit Reversibility</strong>: A complete historical snapshot is
                securely archived in the permanent audit ledger to allow administrative reversal if
                needed.
              </li>
            </ul>
          </div>

          {formError && (
            <div className="p-3 rounded-xl bg-hd-danger-background dark:bg-hd-danger-background/40 border border-hd-danger dark:border-hd-danger text-hd-caption text-hd-danger dark:text-hd-danger flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            <div className="p-4 rounded-xl border border-hd-danger dark:border-hd-danger/50 bg-hd-danger-background/30 dark:bg-hd-danger-background/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-hd-caption font-bold uppercase tracking-wider text-hd-danger dark:text-hd-danger">
                  Source Patient (Duplicate)
                </span>
                <span className="text-hd-caption font-semibold px-2 py-0.5 rounded-full bg-hd-danger-background dark:bg-hd-danger-background/40 text-hd-danger dark:text-hd-danger">
                  Will be merged away
                </span>
              </div>
              <PatientSearchSelect
                label="Source Patient Record (Duplicate)"
                placeholder="Search by Name, Phone, CNIC, or Record ID"
                value={sourcePatientId}
                onChange={(id, patient) => {
                  setSourcePatientId(id);
                  setSourcePatient(patient || null);
                }}
                required
                variant="source"
                helperText="Data will be transferred away from this record."
              />
            </div>

            <div className="p-4 rounded-xl border border-hd-success dark:border-hd-success/50 bg-hd-success-background/30 dark:bg-hd-success-background/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-hd-caption font-bold uppercase tracking-wider text-hd-success dark:text-hd-success">
                  Primary Patient (Surviving)
                </span>
                <span className="text-hd-caption font-semibold px-2 py-0.5 rounded-full bg-hd-success-background dark:bg-hd-success-background/40 text-hd-success dark:text-hd-success">
                  Retains active identity
                </span>
              </div>
              <PatientSearchSelect
                label="Primary Patient Record to Keep (Surviving)"
                placeholder="Search by Name, Phone, CNIC, or Record ID"
                value={targetPatientId}
                onChange={(id, patient) => {
                  setTargetPatientId(id);
                  setTargetPatient(patient || null);
                }}
                required
                variant="target"
                helperText="This record survives and receives all clinical data."
              />
            </div>
          </div>

          <div className="flex justify-center">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSwap}
              leftIcon={<ArrowRightLeft className="w-3.5 h-3.5 text-hd-secondary" />}
            >
              Swap Source & Target
            </Button>
          </div>

          <div className="space-y-1">
            <label className="text-hd-caption font-semibold text-hd-text-secondary dark:text-hd-text-secondary flex items-center gap-1">
              <FileText className="w-3.5 h-3.5 text-hd-secondary" />
              Clinical / Administrative Merge Justification{' '}
              <span className="text-hd-danger">*</span>
            </label>
            <textarea
              className="w-full px-3.5 py-2.5 rounded-xl text-hd-body-small border border-hd-border dark:border-hd-border bg-hd-surface dark:bg-hd-surface text-hd-text-secondary dark:text-hd-text-secondary focus:outline-hidden focus:ring-4 focus:ring-hd-secondary/15 focus:border-hd-secondary"
              rows={3}
              placeholder="e.g. Patient verified at front desk with valid CNIC. Confirmed dual registration created during hospital intake on 2026-10-14..."
              value={mergeReason}
              onChange={(e) => setMergeReason(e.target.value)}
            />
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={handleExecuteMerge}
        title="Execute Permanent Record Merge"
        description={`You are about to merge Source Patient ${sourcePatient?.fullName ? `"${sourcePatient.fullName}"` : 'record'} into Primary Patient ${targetPatient?.fullName ? `"${targetPatient.fullName}"` : 'record'}. All medical encounters, diagnostic results, medication orders, and unique identifiers will be safely consolidated into the primary profile. This action will be permanently recorded in the healthcare audit trail. Are you sure you wish to proceed?`}
        confirmLabel="Confirm & Execute Merge"
        type="danger"
        requireReason={false}
        isLoading={isSubmitting}
      />
    </>
  );
}
