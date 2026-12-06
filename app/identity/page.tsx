'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { ErrorState, PageHeader } from '@/components/ui/States';
import { RoleGuard } from '@/components/layout/RoleGuard';
import { StatCard } from '@/components/ui/StatCard';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { identityService } from '@/services/identityService';
import { IdentityReviewTask, ReviewTaskStatus } from '@/types/identity';
import { ReviewTasksQueue } from '@/components/identity/ReviewTasksQueue';
import { ComparisonModal } from '@/components/identity/ComparisonModal';
import { MergePatientsModal } from '@/components/identity/MergePatientsModal';
import { MoveRecordModal } from '@/components/identity/MoveRecordModal';
import { MergeHistoryModal } from '@/components/identity/MergeHistoryModal';
import { DetectDuplicatesModal } from '@/components/identity/DetectDuplicatesModal';
import {
  Fingerprint,
  GitMerge,
  FolderSync,
  History,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';

export default function IdentityManagementPage() {
  const { isSuperAdmin, hasRole } = useAuth();
  const { success, error: toastError } = useToast();

  const canDetect = isSuperAdmin;
  const canMerge = isSuperAdmin;
  const canMove = isSuperAdmin || hasRole('verification_admin');
  const canResolve = isSuperAdmin || hasRole('verification_admin');

  // Queue State
  const [tasks, setTasks] = useState<IdentityReviewTask[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<ReviewTaskStatus | 'all'>('open');
  const [patientIdSearch, setPatientIdSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  // Telemetry Counts
  const [openTasksCount, setOpenTasksCount] = useState(0);
  const [confirmedSameCount, setConfirmedSameCount] = useState(0);
  const [confirmedDifferentCount, setConfirmedDifferentCount] = useState(0);

  // Active Tab
  const [activeTab, setActiveTab] = useState<'queue' | 'merge' | 'move' | 'history'>('queue');

  // Modals State
  const [selectedTaskForComparison, setSelectedTaskForComparison] =
    useState<IdentityReviewTask | null>(null);
  const [isComparisonOpen, setIsComparisonOpen] = useState(false);
  const [isProcessingResolution, setIsProcessingResolution] = useState(false);

  const [isMergeModalOpen, setIsMergeModalOpen] = useState(false);
  const [isMoveModalOpen, setIsMoveModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isDetectModalOpen, setIsDetectModalOpen] = useState(false);

  // Initial patient ID for history modal
  const [historyPatientId, setHistoryPatientId] = useState('');

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    try {
      const res = await identityService.listReviewTasks({
        page: currentPage,
        limit: 15,
        status: statusFilter,
        patientId: patientIdSearch,
      });

      setTasks(res.tasks);
      setTotalCount(res.total);
      setTotalPages(res.totalPages);

      if (statusFilter === 'open') {
        setOpenTasksCount(res.total);
      }
    } catch {
      setLoadFailed(true);
      toastError('Connection Error', 'Unable to retrieve review tasks from Master Patient Index.');
    } finally {
      setLoading(false);
    }
  }, [currentPage, statusFilter, patientIdSearch, toastError]);

  // Initial telemetry load
  useEffect(() => {
    const loadTelemetry = async () => {
      try {
        const [openRes, confirmedSameRes, confirmedDiffRes] = await Promise.all([
          identityService.listReviewTasks({ status: 'open', limit: 1 }),
          identityService.listReviewTasks({ status: 'confirmed_same', limit: 1 }),
          identityService.listReviewTasks({ status: 'confirmed_different', limit: 1 }),
        ]);
        setOpenTasksCount(openRes.total);
        setConfirmedSameCount(confirmedSameRes.total);
        setConfirmedDifferentCount(confirmedDiffRes.total);
      } catch {
        // Silently tolerate telemetry errors
      }
    };
    loadTelemetry();
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const handleOpenComparison = (task: IdentityReviewTask) => {
    setSelectedTaskForComparison(task);
    setIsComparisonOpen(true);
  };

  const handleResolveTask = async (
    taskId: string,
    resolution: 'confirmed_same' | 'confirmed_different' | 'dismissed',
    notes?: string,
    targetPatientId?: string
  ) => {
    setIsProcessingResolution(true);
    try {
      if (resolution === 'confirmed_same') {
        const currentTask = selectedTaskForComparison;
        const defaultSurvivingId = currentTask?.patientId || currentTask?.primaryPatientId || '';
        const targetId = targetPatientId || defaultSurvivingId;
        const sourceId =
          targetId === defaultSurvivingId ? currentTask?.candidatePatientId : defaultSurvivingId;

        // If the admin explicitly chose the candidate record as the surviving master (reversed direction),
        // call mergePatients with targetPatientId, sourcePatientId, and reviewTaskId so the backend
        // executes the merge in that direction and marks the review task resolved atomically.
        // Otherwise (standard direction: primary survives), resolveReviewTask performs the atomic merge.
        if (targetId && targetId !== defaultSurvivingId && sourceId) {
          await identityService.mergePatients({
            sourcePatientId: sourceId,
            targetPatientId: targetId,
            reason: notes || `Confirmed duplicate from review task ${taskId}`,
            reviewTaskId: taskId,
          });
        } else {
          await identityService.resolveReviewTask(taskId, {
            resolution: 'confirmed_same',
            reason: notes,
          });
        }
      } else {
        await identityService.resolveReviewTask(taskId, {
          resolution,
          reason: notes,
        });
      }

      success(
        'Review Task Resolved',
        resolution === 'confirmed_same'
          ? 'Patient identities confirmed identical and records merged.'
          : resolution === 'confirmed_different'
            ? 'Candidates confirmed as distinct individuals.'
            : 'Review task dismissed.'
      );

      fetchTasks();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to resolve review task';
      toastError('Resolution Error', msg);
    } finally {
      setIsProcessingResolution(false);
    }
  };

  return (
    <AdminLayout>
      <RoleGuard allowedRoles={['super_admin', 'verification_admin', 'support_admin']}>
        <div className="space-y-6">
          {/* Header Title Section */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-2xl bg-hd-primary text-hd-primary-foreground shadow-xs">
                  <Fingerprint className="w-6 h-6 text-hd-secondary" />
                </div>
                <div>
                  <PageHeader title="Master Patient Index & Identity Management" />
                  <p className="text-hd-body-small text-hd-text-secondary dark:text-hd-text-secondary">
                    Review duplicate patient candidates, execute safe clinical merges, reverse
                    merges, and reassign mislinked clinical records.
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Action Toolbar */}
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="md"
                onClick={() => {
                  setHistoryPatientId('');
                  setIsHistoryModalOpen(true);
                }}
                leftIcon={<History className="w-4 h-4 text-hd-secondary" />}
              >
                Audit History
              </Button>

              {canMove && (
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => setIsMoveModalOpen(true)}
                  leftIcon={<FolderSync className="w-4 h-4 text-hd-secondary" />}
                >
                  Move Mislinked Record
                </Button>
              )}

              {canMerge && (
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => setIsMergeModalOpen(true)}
                  leftIcon={<GitMerge className="w-4 h-4 text-hd-secondary" />}
                >
                  New Patient Merge
                </Button>
              )}
            </div>
          </div>

          {/* Telemetry Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Open Review Tasks"
              value={openTasksCount}
              subtitle="Pending administrator review"
              icon={<Fingerprint className="w-5 h-5 text-hd-warning" />}
              trend={
                openTasksCount > 0
                  ? { value: String(openTasksCount), isPositive: false }
                  : undefined
              }
            />

            <StatCard
              title="Confirmed Merges"
              value={confirmedSameCount}
              subtitle="Identities consolidated"
              icon={<GitMerge className="w-5 h-5 text-hd-success" />}
            />

            <StatCard
              title="Confirmed Different"
              value={confirmedDifferentCount}
              subtitle="Distinct patient pairs verified"
              icon={<CheckCircle2 className="w-5 h-5 text-hd-secondary" />}
            />

            <StatCard
              title="MPI Matching Engine"
              value="Operational"
              subtitle="Additive Scoring & RLS Active"
              icon={<ShieldCheck className="w-5 h-5 text-hd-info dark:text-hd-info" />}
            />
          </div>

          {/* Navigation Sub-Tabs */}
          <div className="flex items-center gap-2 border-b border-hd-border dark:border-hd-border pb-2">
            <button
              type="button"
              onClick={() => setActiveTab('queue')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-hd-caption font-bold transition-all ${
                activeTab === 'queue'
                  ? 'bg-hd-primary text-hd-primary-foreground shadow-xs'
                  : 'text-hd-text-secondary dark:text-hd-text-secondary hover:bg-hd-surface-muted dark:hover:bg-hd-surface-muted'
              }`}
            >
              <Fingerprint className="w-4 h-4" />
              Duplicate Review Queue
              {openTasksCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-hd-secondary text-hd-primary-foreground text-hd-caption">
                  {openTasksCount}
                </span>
              )}
            </button>

            {canMerge && (
              <button
                type="button"
                onClick={() => setIsMergeModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-hd-caption font-bold text-hd-text-secondary dark:text-hd-text-secondary hover:bg-hd-surface-muted dark:hover:bg-hd-surface-muted transition-all"
              >
                <GitMerge className="w-4 h-4 text-hd-success" />
                Patient Merge Tool
              </button>
            )}

            {canMove && (
              <button
                type="button"
                onClick={() => setIsMoveModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-hd-caption font-bold text-hd-text-secondary dark:text-hd-text-secondary hover:bg-hd-surface-muted dark:hover:bg-hd-surface-muted transition-all"
              >
                <FolderSync className="w-4 h-4 text-hd-success" />
                Move Clinical Record
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setHistoryPatientId('');
                setIsHistoryModalOpen(true);
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-hd-caption font-bold text-hd-text-secondary dark:text-hd-text-secondary hover:bg-hd-surface-muted dark:hover:bg-hd-surface-muted transition-all"
            >
              <History className="w-4 h-4 text-hd-info" />
              Correction History & Undo
            </button>
          </div>

          {/* Tab 1: Review Tasks Queue */}
          {loadFailed ? (
            <ErrorState onRetry={() => void fetchTasks()}>
              This list could not be loaded.
            </ErrorState>
          ) : (
            <ReviewTasksQueue
              tasks={tasks}
              total={totalCount}
              totalPages={totalPages}
              currentPage={currentPage}
              onPageChange={setCurrentPage}
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              patientIdSearch={patientIdSearch}
              onPatientIdSearchChange={setPatientIdSearch}
              loading={loading}
              onRefresh={fetchTasks}
              onOpenComparison={handleOpenComparison}
              onOpenDetectModal={() => setIsDetectModalOpen(true)}
              canDetect={canDetect}
            />
          )}
        </div>

        {/* Modals */}
        <ComparisonModal
          isOpen={isComparisonOpen}
          onClose={() => setIsComparisonOpen(false)}
          task={selectedTaskForComparison}
          onResolve={handleResolveTask}
          isProcessing={isProcessingResolution}
          canResolve={canResolve}
        />

        <MergePatientsModal
          isOpen={isMergeModalOpen}
          onClose={() => setIsMergeModalOpen(false)}
          onSuccess={fetchTasks}
        />

        <MoveRecordModal
          isOpen={isMoveModalOpen}
          onClose={() => setIsMoveModalOpen(false)}
          onSuccess={fetchTasks}
        />

        <MergeHistoryModal
          isOpen={isHistoryModalOpen}
          onClose={() => setIsHistoryModalOpen(false)}
          initialPatientId={historyPatientId}
        />

        <DetectDuplicatesModal
          isOpen={isDetectModalOpen}
          onClose={() => setIsDetectModalOpen(false)}
          onSuccess={fetchTasks}
        />
      </RoleGuard>
    </AdminLayout>
  );
}
