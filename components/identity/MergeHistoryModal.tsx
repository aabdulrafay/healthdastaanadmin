'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DataLoader } from '@/components/ui/DataLoader';
import { identityService } from '@/services/identityService';
import { PatientMergeHistoryRecord } from '@/types/identity';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { formatDate } from '@/lib/utils';
import { RotateCcw, Search, History } from 'lucide-react';

interface MergeHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPatientId?: string;
}

export function MergeHistoryModal({
  isOpen,
  onClose,
  initialPatientId = '',
}: MergeHistoryModalProps) {
  const { isSuperAdmin } = useAuth();
  const { success, error: toastError } = useToast();

  const [patientIdInput, setPatientIdInput] = useState(initialPatientId);
  const [activePatientId, setActivePatientId] = useState(initialPatientId);
  const [historyItems, setHistoryItems] = useState<PatientMergeHistoryRecord[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);

  // Undo Dialog State
  const [selectedRecordToUndo, setSelectedRecordToUndo] =
    useState<PatientMergeHistoryRecord | null>(null);
  const [isUndoConfirmOpen, setIsUndoConfirmOpen] = useState(false);
  const [isUndoing, setIsUndoing] = useState(false);

  const fetchHistory = useCallback(
    async (targetId: string, page = 1) => {
      if (!targetId.trim()) return;
      setLoading(true);
      try {
        const res = await identityService.getMergeHistory(targetId.trim(), { page, limit: 10 });
        setHistoryItems(res.items);
        setTotalCount(res.total);
        setCurrentPage(page);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to retrieve patient merge history';
        toastError('History Lookup Error', msg);
        setHistoryItems([]);
        setTotalCount(0);
      } finally {
        setLoading(false);
      }
    },
    [toastError]
  );

  useEffect(() => {
    if (isOpen && initialPatientId) {
      setPatientIdInput(initialPatientId);
      setActivePatientId(initialPatientId);
      fetchHistory(initialPatientId, 1);
    }
  }, [isOpen, initialPatientId, fetchHistory]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientIdInput.trim()) return;
    setActivePatientId(patientIdInput.trim());
    fetchHistory(patientIdInput.trim(), 1);
  };

  const handleStartUndo = (record: PatientMergeHistoryRecord) => {
    setSelectedRecordToUndo(record);
    setIsUndoConfirmOpen(true);
  };

  const handleExecuteUndo = async (reason: string) => {
    if (!selectedRecordToUndo) return;
    setIsUndoing(true);
    try {
      await identityService.undoMerge(selectedRecordToUndo.id, { reason });
      success(
        'Merge Successfully Undone',
        'Original patient records and clinical links were restored.'
      );
      setIsUndoConfirmOpen(false);
      setSelectedRecordToUndo(null);
      fetchHistory(activePatientId, currentPage);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to reverse merge';
      toastError('Undo Reversal Conflict', msg);
    } finally {
      setIsUndoing(false);
    }
  };

  const getActionBadge = (action: string) => {
    switch (action) {
      case 'merge':
        return (
          <Badge variant="blocked" size="sm">
            Merge
          </Badge>
        );
      case 'undo':
        return (
          <Badge variant="amber" size="sm">
            Undo
          </Badge>
        );
      case 'move':
        return (
          <Badge variant="cyan" size="sm">
            Move Record
          </Badge>
        );
      default:
        return (
          <Badge variant="neutral" size="sm">
            {action}
          </Badge>
        );
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Patient Identity & Merge Correction History"
        subtitle="Immutable append-only audit trail of all merges, reversals, and clinical record movements"
        maxWidth="4xl"
        footer={
          <div className="flex items-center justify-between w-full">
            <span className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary">
              {totalCount} total history record(s) found
            </span>
            <Button variant="ghost" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <form onSubmit={handleSearch} className="flex gap-2 items-center">
            <div className="flex-1">
              <Input
                placeholder="Enter Patient Record Identifier to view full identity correction trail..."
                value={patientIdInput}
                onChange={(e) => setPatientIdInput(e.target.value)}
              />
            </div>
            <Button
              type="submit"
              variant="primary"
              size="md"
              leftIcon={<Search className="w-4 h-4" />}
            >
              Search History
            </Button>
          </form>

          <div className="rounded-2xl border border-hd-border dark:border-hd-border bg-hd-surface dark:bg-hd-surface overflow-hidden">
            {loading ? (
              <DataLoader message="Querying Master Patient Index audit ledger..." />
            ) : historyItems.length === 0 ? (
              <div className="p-8 text-center text-hd-body-small text-hd-text-secondary dark:text-hd-text-secondary space-y-2">
                <History className="w-8 h-8 text-hd-text-secondary dark:text-hd-text-secondary mx-auto" />
                <p>
                  {activePatientId
                    ? `No identity corrections or merge actions recorded for patient ID ${activePatientId}.`
                    : 'Enter a Patient Identifier above to inspect merge and correction history.'}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-hd-caption">
                  <thead className="bg-hd-surface-muted dark:bg-hd-surface-muted/60 border-b border-hd-border dark:border-hd-border text-hd-text-secondary dark:text-hd-text-secondary uppercase tracking-wider font-bold">
                    <tr>
                      <th className="py-3 px-4">Action</th>
                      <th className="py-3 px-4">Involved Patient Profiles</th>
                      <th className="py-3 px-4">Clinical Reference</th>
                      <th className="py-3 px-4">Reason & Justification</th>
                      <th className="py-3 px-4">Admin Actor & Date</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hd-border dark:divide-hd-border">
                    {historyItems.map((rec) => (
                      <tr
                        key={rec.id}
                        className="hover:bg-hd-surface-muted/50 dark:hover:bg-hd-surface-muted/30 transition-colors"
                      >
                        <td className="py-3 px-4 whitespace-nowrap">
                          {getActionBadge(rec.action)}
                        </td>
                        <td className="py-3 px-4 font-mono text-hd-caption space-y-1">
                          <div>
                            <span className="text-hd-text-secondary">Primary:</span>{' '}
                            <span className="text-hd-text-secondary dark:text-hd-text-secondary">
                              {rec.patientId}
                            </span>
                          </div>
                          {rec.otherPatientId && (
                            <div>
                              <span className="text-hd-text-secondary">Related:</span>{' '}
                              <span className="text-hd-text-secondary dark:text-hd-text-secondary">
                                {rec.otherPatientId}
                              </span>
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-hd-text-secondary dark:text-hd-text-secondary font-mono text-hd-caption">
                          {rec.recordRef || '—'}
                        </td>
                        <td
                          className="py-3 px-4 text-hd-text-secondary dark:text-hd-text-secondary max-w-xs truncate"
                          title={rec.reason}
                        >
                          {rec.reason}
                        </td>
                        <td className="py-3 px-4 text-hd-text-secondary dark:text-hd-text-secondary whitespace-nowrap">
                          <p>{formatDate(rec.createdAt)}</p>
                          <p className="font-mono text-hd-caption text-hd-text-secondary">
                            By {rec.doneByUserId}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {rec.action === 'merge' && isSuperAdmin && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleStartUndo(rec)}
                              leftIcon={<RotateCcw className="w-3.5 h-3.5 text-hd-warning" />}
                            >
                              Undo Merge
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={isUndoConfirmOpen}
        onClose={() => setIsUndoConfirmOpen(false)}
        onConfirm={handleExecuteUndo}
        title="Confirm Patient Merge Reversal"
        description={`Are you sure you want to reverse this patient merge? The original patient profile will be reactivated, and moved clinical records, prescriptions, and unique identifiers will be transactionally returned to their pre-merge state.`}
        confirmLabel="Execute Reversal"
        type="danger"
        requireReason={true}
        reasonPlaceholder="Mandatory reason for reversing this merge action (e.g. Identity conflict confirmed by attending physician)..."
        isLoading={isUndoing}
      />
    </>
  );
}
