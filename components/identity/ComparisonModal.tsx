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
            ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-500/40 ring-2 ring-emerald-500/20'
            : 'bg-white dark:bg-[#111C2A] border-slate-200 dark:border-slate-800 shadow-xs'
        }`}
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#002654] dark:text-[#ABC7FE]">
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
            <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
              <input
                type="radio"
                name="targetSelection"
                checked={selectedTargetId === patientId}
                onChange={() => setSelectedTargetId(patientId)}
                className="w-4 h-4 text-[#00A896] focus:ring-[#00A896]"
              />
              <span
                className={
                  selectedTargetId === patientId
                    ? 'text-emerald-700 dark:text-emerald-400 font-bold'
                    : 'text-slate-600 dark:text-slate-400'
                }
              >
                Surviving Profile
              </span>
            </label>
          )}
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Full Name</p>
            <p className="text-base font-bold text-[#002654] dark:text-white">
              {patient?.givenName} {patient?.familyName || ''}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> Date of Birth
              </p>
              <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                {patient?.birthDate ? formatSimpleDate(patient.birthDate) : 'Not Provided'}
              </p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400 font-medium">Gender</p>
              <p className="font-semibold capitalize text-slate-800 dark:text-slate-200 mt-0.5">
                {patient?.gender || 'Unknown'}
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
            <p className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1">
              <Hash className="w-3.5 h-3.5 text-[#00A896]" /> Identifiers & Provenance
            </p>

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between items-center py-1 px-2 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                <span className="text-slate-500 dark:text-slate-400">CNIC Hash:</span>
                <span className="font-mono font-medium text-slate-700 dark:text-slate-300">
                  {cnic ? maskCNIC(cnic) : 'None'}
                </span>
              </div>
              <div className="flex justify-between items-center py-1 px-2 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                <span className="text-slate-500 dark:text-slate-400">Phone:</span>
                <span className="font-mono font-medium text-slate-700 dark:text-slate-300">
                  {phone ? maskPhone(phone) : 'None'}
                </span>
              </div>
              {passport && (
                <div className="flex justify-between items-center py-1 px-2 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-slate-500 dark:text-slate-400">Passport:</span>
                  <span className="font-mono font-medium text-slate-700 dark:text-slate-300">
                    {passport}
                  </span>
                </div>
              )}
              {otherIdentifiers && otherIdentifiers.length > 0 && (
                <div className="pt-1">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Other Identifiers:
                  </p>
                  {otherIdentifiers.map((ident) => (
                    <div
                      key={ident.id}
                      className="flex justify-between items-center text-[11px] py-0.5 font-mono text-slate-600 dark:text-slate-300"
                    >
                      <span>{ident.idType}:</span>
                      <span>{ident.value}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="font-medium">Patient Identifier: </span>
            <span className="font-mono select-all text-slate-600 dark:text-slate-300">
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
        <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700">
          Match Score: {score} / 100 (Strong Match)
        </span>
      );
    }
    if (score >= 50) {
      return (
        <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
          Match Score: {score} / 100 (Moderate Match)
        </span>
      );
    }
    return (
      <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-300 dark:border-slate-700">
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
            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Info className="w-4 h-4 text-[#00A896] shrink-0" />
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
                    leftIcon={<XCircle className="w-4 h-4 text-slate-400" />}
                  >
                    Dismiss
                  </Button>

                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleStartResolution('confirmed_different')}
                    disabled={isProcessing}
                    leftIcon={<UserX className="w-4 h-4 text-amber-500" />}
                  >
                    Confirm Different
                  </Button>

                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleStartResolution('confirmed_same')}
                    disabled={isProcessing}
                    leftIcon={<GitMerge className="w-4 h-4 text-[#0ED2B0]" />}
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
          <div className="rounded-2xl p-4 bg-gradient-to-r from-[#002654]/5 via-[#00A896]/10 to-[#0B3C78]/5 dark:from-[#002654]/40 dark:via-[#00A896]/20 dark:to-[#0B3C78]/30 border border-[#00A896]/20 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Fingerprint className="w-5 h-5 text-[#00A896]" />
                <span className="font-bold text-sm text-[#002654] dark:text-white">
                  Algorithmic Identity Matching Evidence
                </span>
              </div>
              {getScoreBadge(task.matchScore)}
            </div>

            <div className="flex flex-wrap gap-2 pt-1 text-xs">
              {typeof task.matchReason === 'object' && task.matchReason?.cnicMatch && (
                <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold border border-emerald-500/30">
                  ✓ Verified CNIC Hash Match (+50)
                </span>
              )}
              {typeof task.matchReason === 'object' && task.matchReason?.phoneMatch && (
                <span className="px-2.5 py-1 rounded-lg bg-teal-500/15 text-teal-700 dark:text-teal-300 font-semibold border border-teal-500/30">
                  ✓ Pakistani Phone Match (+25)
                </span>
              )}
              {typeof task.matchReason === 'object' && task.matchReason?.passportMatch && (
                <span className="px-2.5 py-1 rounded-lg bg-blue-500/15 text-blue-700 dark:text-blue-300 font-semibold border border-blue-500/30">
                  ✓ Passport Number Match (+30)
                </span>
              )}
              {typeof task.matchReason === 'object' && task.matchReason?.demographicMatch && (
                <span className="px-2.5 py-1 rounded-lg bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-semibold border border-indigo-500/30">
                  ✓ Demographics Match (+25)
                </span>
              )}
              {typeof task.matchReason === 'object' && task.matchReason?.cnicConflict && (
                <span className="px-2.5 py-1 rounded-lg bg-red-500/15 text-red-700 dark:text-red-300 font-semibold border border-red-500/30">
                  ⚠ Different National Identifiers Conflict (-50)
                </span>
              )}
              {typeof task.matchReason === 'string' && task.matchReason && (
                <span className="px-2.5 py-1 rounded-lg bg-slate-500/15 text-slate-700 dark:text-slate-300 font-semibold border border-slate-500/30">
                  {task.matchReason}
                </span>
              )}
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 italic">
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

            <div className="hidden md:flex flex-col items-center justify-center px-1 text-slate-400">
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
            <div className="rounded-xl p-3.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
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
                <p className="text-slate-500 dark:text-slate-400">
                  Resolved on {formatDate(task.resolvedAt)} by Administrator{' '}
                  <span className="font-mono">{task.resolvedByUserId || 'System'}</span>
                </p>
              )}
              {task.resolutionNotes && (
                <p className="text-slate-600 dark:text-slate-300">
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
