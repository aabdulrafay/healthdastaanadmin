'use client';

import React, { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { IdentityReviewTask, PatientProfile } from '@/types/identity';
import { maskCNIC, maskPhone } from '@/lib/sanitizer';
import { formatDate, formatSimpleDate } from '@/lib/utils';
import {
  UserX,
  XCircle,
  GitMerge,
  ArrowRight,
  Info,
  Calendar,
  Hash,
  Fingerprint,
} from 'lucide-react';

interface ComparisonModalProps {
  isOpen: boolean;
  onClose: () => void;
  task: IdentityReviewTask | null;
  onResolve: (
    taskId: string,
    resolution: 'confirmed_same' | 'confirmed_different' | 'dismissed',
    notes?: string,
    targetPatientId?: string
  ) => Promise<void>;
  isProcessing: boolean;
  canResolve: boolean;
}

export function ComparisonModal({
  isOpen,
  onClose,
  task,
  onResolve,
  isProcessing,
  canResolve,
}: ComparisonModalProps) {
  const [resolutionType, setResolutionType] = useState<
    'confirmed_same' | 'confirmed_different' | 'dismissed' | null
  >(null);
  const [selectedTargetId, setSelectedTargetId] = useState<string>('');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  if (!task) return null;

  const primary = task.patient || task.primaryPatient;
  const candidate = task.candidatePatient;
  const primaryPatientId = task.patientId || task.primaryPatientId || '';

  const handleStartResolution = (type: 'confirmed_same' | 'confirmed_different' | 'dismissed') => {
    setResolutionType(type);
    if (type === 'confirmed_same') {
      setSelectedTargetId(primaryPatientId);
    }
    setResolutionNotes('');
    setIsConfirmOpen(true);
  };

  const handleExecuteResolution = async (reasonFromDialog: string) => {
    if (!resolutionType) return;
    const finalNotes = reasonFromDialog || resolutionNotes;
    await onResolve(
      task.id,
      resolutionType,
      finalNotes,
      resolutionType === 'confirmed_same' ? selectedTargetId : undefined
    );
    setIsConfirmOpen(false);
    onClose();
  };

  const renderPatientCard = (
    patient: PatientProfile | undefined,
    patientId: string,
    label: string,
    isTarget: boolean
  ) => {
    const cnic = patient?.identifiers?.find((i) => i.idType === 'cnic_hash')?.value;
    const phone = patient?.identifiers?.find((i) => i.idType === 'phone')?.value;
    const passport = patient?.identifiers?.find((i) => i.idType === 'passport')?.value;
    const otherIdentifiers = patient?.identifiers?.filter(
      (i) => !['cnic_hash', 'phone', 'passport'].includes(i.idType)
    );

    return (
      <div
        className={`flex-1 rounded-2xl p-5 border transition-all ${
          isTarget && resolutionType === 'confirmed_same'
            ? 'bg-hd-success-background/50 dark:bg-hd-success-background/20 border-hd-success/40 ring-2 ring-hd-focus-ring/20'
            : 'bg-hd-surface dark:bg-hd-surface border-hd-border dark:border-hd-border shadow-xs'
        }`}
      >
        <div className="flex items-center justify-between pb-3 border-b border-hd-border dark:border-hd-border">
          <div className="flex items-center gap-2">
            <span className="text-hd-caption font-bold uppercase tracking-wider text-hd-primary dark:text-hd-info">
              {label}
            </span>
            {patient?.userId ? (
              <Badge variant="active" size="sm">
                Registered User
              </Badge>
            ) : (
              <Badge variant="neutral" size="sm">
                Unregistered Record
              </Badge>
            )}
          </div>
          {resolutionType === 'confirmed_same' && (
            <label className="flex items-center gap-1.5 text-hd-caption font-semibold cursor-pointer">
              <input
                type="radio"
                name="targetSelection"
                checked={selectedTargetId === patientId}
                onChange={() => setSelectedTargetId(patientId)}
                className="w-4 h-4 text-hd-secondary focus:ring-hd-secondary"
              />
              <span
                className={
                  selectedTargetId === patientId
                    ? 'text-hd-success dark:text-hd-success font-bold'
                    : 'text-hd-text-secondary dark:text-hd-text-secondary'
                }
              >
                Surviving Profile
              </span>
            </label>
          )}
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary font-medium">
              Full Name
            </p>
            <p className="text-hd-body font-bold text-hd-primary dark:text-hd-primary-foreground">
              {patient?.givenName} {patient?.familyName || ''}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-hd-caption">
            <div>
              <p className="text-hd-text-secondary dark:text-hd-text-secondary font-medium flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> Date of Birth
              </p>
              <p className="font-semibold text-hd-text-secondary dark:text-hd-text-secondary mt-0.5">
                {patient?.birthDate ? formatSimpleDate(patient.birthDate) : 'Not Provided'}
              </p>
            </div>
            <div>
              <p className="text-hd-text-secondary dark:text-hd-text-secondary font-medium">
                Gender
              </p>
              <p className="font-semibold capitalize text-hd-text-secondary dark:text-hd-text-secondary mt-0.5">
                {patient?.gender || 'Unknown'}
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-hd-border dark:border-hd-border space-y-2.5">
            <p className="text-hd-caption font-bold text-hd-text-secondary dark:text-hd-text-secondary uppercase tracking-wider flex items-center gap-1">
              <Hash className="w-3.5 h-3.5 text-hd-secondary" /> Identifiers & Provenance
            </p>

            <div className="space-y-1.5 text-hd-caption">
              <div className="flex justify-between items-center py-1 px-2 rounded-lg bg-hd-surface-muted dark:bg-hd-surface-muted/60">
                <span className="text-hd-text-secondary dark:text-hd-text-secondary">
                  CNIC Hash:
                </span>
                <span className="font-mono font-medium text-hd-text-secondary dark:text-hd-text-secondary">
                  {cnic ? maskCNIC(cnic) : 'None'}
                </span>
              </div>
              <div className="flex justify-between items-center py-1 px-2 rounded-lg bg-hd-surface-muted dark:bg-hd-surface-muted/60">
                <span className="text-hd-text-secondary dark:text-hd-text-secondary">Phone:</span>
                <span className="font-mono font-medium text-hd-text-secondary dark:text-hd-text-secondary">
                  {phone ? maskPhone(phone) : 'None'}
                </span>
              </div>
              {passport && (
                <div className="flex justify-between items-center py-1 px-2 rounded-lg bg-hd-surface-muted dark:bg-hd-surface-muted/60">
                  <span className="text-hd-text-secondary dark:text-hd-text-secondary">
                    Passport:
                  </span>
                  <span className="font-mono font-medium text-hd-text-secondary dark:text-hd-text-secondary">
                    {passport}
                  </span>
                </div>
              )}
              {otherIdentifiers && otherIdentifiers.length > 0 && (
                <div className="pt-1">
                  <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary">
                    Other Identifiers:
                  </p>
                  {otherIdentifiers.map((ident) => (
                    <div
                      key={ident.id}
                      className="flex justify-between items-center text-hd-caption py-0.5 font-mono text-hd-text-secondary dark:text-hd-text-secondary"
                    >
                      <span>{ident.idType}:</span>
                      <span>{ident.value}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="pt-2 border-t border-hd-border dark:border-hd-border text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary">
            <span className="font-medium">Patient Identifier: </span>
            <span className="font-mono select-all text-hd-text-secondary dark:text-hd-text-secondary">
              {patientId}
            </span>
          </div>
        </div>
      </div>
    );
  };

  const getScoreBadge = (score: number) => {
    if (score >= 75) {
      return (
        <span className="px-3 py-1 rounded-full text-hd-caption font-extrabold bg-hd-success-background text-hd-success dark:bg-hd-success-background dark:text-hd-success border border-hd-success dark:border-hd-success">
          Match Score: {score} / 100 (Strong Match)
        </span>
      );
    }
    if (score >= 50) {
      return (
        <span className="px-3 py-1 rounded-full text-hd-caption font-extrabold bg-hd-warning-background text-hd-warning dark:bg-hd-warning-background dark:text-hd-warning border border-hd-warning dark:border-hd-warning">
          Match Score: {score} / 100 (Moderate Match)
        </span>
      );
    }
    return (
      <span className="px-3 py-1 rounded-full text-hd-caption font-extrabold bg-hd-surface-muted text-hd-text-secondary dark:bg-hd-surface-muted dark:text-hd-text-secondary border border-hd-border dark:border-hd-border">
        Match Score: {score} / 100 (Weak Match)
      </span>
    );
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Duplicate Candidate Identity Comparison"
        subtitle={`Review Task ID: ${task.id} • Created ${formatDate(task.createdAt)}`}
        maxWidth="4xl"
        footer={
          <div className="flex flex-col sm:flex-row items-center justify-between w-full gap-3 pt-2">
            <div className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary flex items-center gap-1.5">
              <Info className="w-4 h-4 text-hd-secondary shrink-0" />
              <span>
                Resolving as <strong>Confirmed Same</strong> will merge clinical records into the
                surviving profile.
              </span>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <Button variant="ghost" size="sm" onClick={onClose} disabled={isProcessing}>
                Close
              </Button>

              {task.status === 'open' && canResolve && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleStartResolution('dismissed')}
                    disabled={isProcessing}
                    leftIcon={<XCircle className="w-4 h-4 text-hd-text-secondary" />}
                  >
                    Dismiss
                  </Button>

                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleStartResolution('confirmed_different')}
                    disabled={isProcessing}
                    leftIcon={<UserX className="w-4 h-4 text-hd-warning" />}
                  >
                    Confirm Different
                  </Button>

                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleStartResolution('confirmed_same')}
                    disabled={isProcessing}
                    leftIcon={<GitMerge className="w-4 h-4 text-hd-secondary" />}
                  >
                    Confirm Same (Merge)
                  </Button>
                </>
              )}
            </div>
          </div>
        }
      >
        <div className="space-y-6">
          <div className="rounded-2xl p-4 bg-gradient-to-r from-hd-primary/5 via-hd-secondary/10 to-hd-info/5 dark:from-hd-primary/40 dark:via-hd-secondary/20 dark:to-hd-info/30 border border-hd-secondary/20 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Fingerprint className="w-5 h-5 text-hd-secondary" />
                <span className="font-bold text-hd-body-small text-hd-primary dark:text-hd-primary-foreground">
                  Algorithmic Identity Matching Evidence
                </span>
              </div>
              {getScoreBadge(task.matchScore)}
            </div>

            <div className="flex flex-wrap gap-2 pt-1 text-hd-caption">
              {typeof task.matchReason === 'object' && task.matchReason?.cnicMatch && (
                <span className="px-2.5 py-1 rounded-lg bg-hd-success/15 text-hd-success dark:text-hd-success font-semibold border border-hd-success/30">
                  ✓ Verified CNIC Hash Match (+50)
                </span>
              )}
              {typeof task.matchReason === 'object' && task.matchReason?.phoneMatch && (
                <span className="px-2.5 py-1 rounded-lg bg-hd-success/15 text-hd-success dark:text-hd-success font-semibold border border-hd-success/30">
                  ✓ Pakistani Phone Match (+25)
                </span>
              )}
              {typeof task.matchReason === 'object' && task.matchReason?.passportMatch && (
                <span className="px-2.5 py-1 rounded-lg bg-hd-info/15 text-hd-info dark:text-hd-info font-semibold border border-hd-info/30">
                  ✓ Passport Number Match (+30)
                </span>
              )}
              {typeof task.matchReason === 'object' && task.matchReason?.demographicMatch && (
                <span className="px-2.5 py-1 rounded-lg bg-hd-info/15 text-hd-info dark:text-hd-info font-semibold border border-hd-info/30">
                  ✓ Demographics Match (+25)
                </span>
              )}
              {typeof task.matchReason === 'object' && task.matchReason?.cnicConflict && (
                <span className="px-2.5 py-1 rounded-lg bg-hd-danger/15 text-hd-danger dark:text-hd-danger font-semibold border border-hd-danger/30">
                  ⚠ Different National Identifiers Conflict (-50)
                </span>
              )}
              {typeof task.matchReason === 'string' && task.matchReason && (
                <span className="px-2.5 py-1 rounded-lg bg-hd-surface-muted/15 text-hd-text-secondary dark:text-hd-text-secondary font-semibold border border-hd-border/30">
                  {task.matchReason}
                </span>
              )}
            </div>

            <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary italic">
              Notice: Match scores represent additive deterministic signal strength across verified
              identifiers and demographics. They do not constitute probability of identity
              correctness. Administrative verification is mandatory before executing merges.
            </p>
          </div>

          <div className="flex flex-col md:flex-row gap-4 items-stretch">
            {renderPatientCard(
              primary,
              primaryPatientId,
              'Primary Patient Record (A)',
              selectedTargetId === primaryPatientId
            )}

            <div className="hidden md:flex flex-col items-center justify-center px-1 text-hd-text-secondary">
              <ArrowRight className="w-5 h-5" />
            </div>

            {renderPatientCard(
              candidate,
              task.candidatePatientId,
              'Candidate Duplicate (B)',
              selectedTargetId === task.candidatePatientId
            )}
          </div>

          {task.status !== 'open' && (
            <div className="rounded-xl p-3.5 bg-hd-surface-muted dark:bg-hd-surface-muted/80 border border-hd-border dark:border-hd-border text-hd-caption space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-hd-text-secondary dark:text-hd-text-secondary uppercase tracking-wider">
                  Resolution Status:
                </span>
                <Badge
                  variant={
                    task.status === 'confirmed_same'
                      ? 'emerald'
                      : task.status === 'confirmed_different'
                        ? 'amber'
                        : 'neutral'
                  }
                  size="sm"
                >
                  {task.status.replace('_', ' ')}
                </Badge>
              </div>
              {task.resolvedAt && (
                <p className="text-hd-text-secondary dark:text-hd-text-secondary">
                  Resolved on {formatDate(task.resolvedAt)} by Administrator{' '}
                  <span className="font-mono">{task.resolvedByUserId || 'System'}</span>
                </p>
              )}
              {task.resolutionNotes && (
                <p className="text-hd-text-secondary dark:text-hd-text-secondary">
                  <strong>Notes:</strong> {task.resolutionNotes}
                </p>
              )}
            </div>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={handleExecuteResolution}
        title={
          resolutionType === 'confirmed_same'
            ? 'Confirm Identity Match & Execute Merge'
            : resolutionType === 'confirmed_different'
              ? 'Confirm Identities are Different'
              : 'Dismiss Review Task'
        }
        description={
          resolutionType === 'confirmed_same'
            ? `Are you sure these two records represent the same individual? Patient ${
                selectedTargetId === task.primaryPatientId ? 'B (Candidate)' : 'A (Primary)'
              } will be merged into surviving patient ${
                selectedTargetId === task.primaryPatientId ? 'A (Primary)' : 'B (Candidate)'
              }. All clinical data, prescriptions, and unique identifiers will be safely re-linked. This action is auditable and can be undone via the Undo Tool.`
            : resolutionType === 'confirmed_different'
              ? 'Are you sure these two records belong to different individuals? This decision will be recorded to prevent recurring review tasks unless new material evidence is added.'
              : 'Dismiss this identity review task without taking action?'
        }
        confirmLabel={
          resolutionType === 'confirmed_same'
            ? 'Execute Patient Merge'
            : resolutionType === 'confirmed_different'
              ? 'Confirm Different'
              : 'Dismiss Task'
        }
        type={resolutionType === 'confirmed_same' ? 'danger' : 'warning'}
        requireReason={resolutionType === 'confirmed_same'}
        reasonPlaceholder="Specify the clinical verification reason (e.g. Verified matching CNIC and physical medical file in hospital registry)..."
        isLoading={isProcessing}
      />
    </>
  );
}
