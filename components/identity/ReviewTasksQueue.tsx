'use client';

import React from 'react';
import { IdentityReviewTask, ReviewTaskStatus } from '@/types/identity';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SearchInput } from '@/components/ui/SearchInput';
import { Select } from '@/components/ui/Select';
import { DataLoader } from '@/components/ui/DataLoader';
import { maskCNIC, maskPhone } from '@/lib/sanitizer';
import { formatDate, formatSignal } from '@/lib/utils';
import {
  RefreshCw,
  ScanFace,
  ChevronLeft,
  ChevronRight,
  GitCompare,
  ArrowRight,
  Inbox,
} from 'lucide-react';

interface ReviewTasksQueueProps {
  tasks: IdentityReviewTask[];
  total: number;
  totalPages: number;
  currentPage: number;
  onPageChange: (page: number) => void;
  statusFilter: ReviewTaskStatus | 'all';
  onStatusFilterChange: (status: ReviewTaskStatus | 'all') => void;
  patientIdSearch: string;
  onPatientIdSearchChange: (search: string) => void;
  loading: boolean;
  onRefresh: () => void;
  onOpenComparison: (task: IdentityReviewTask) => void;
  onOpenDetectModal: () => void;
  canDetect: boolean;
}

const STATUS_OPTIONS: { label: string; value: ReviewTaskStatus | 'all' }[] = [
  { label: 'All Review Tasks', value: 'all' },
  { label: 'Open (Pending Review)', value: 'open' },
  { label: 'Confirmed Same (Merged)', value: 'confirmed_same' },
  { label: 'Confirmed Different', value: 'confirmed_different' },
  { label: 'Dismissed', value: 'dismissed' },
];

export function ReviewTasksQueue({
  tasks,
  total,
  totalPages,
  currentPage,
  onPageChange,
  statusFilter,
  onStatusFilterChange,
  patientIdSearch,
  onPatientIdSearchChange,
  loading,
  onRefresh,
  onOpenComparison,
  onOpenDetectModal,
  canDetect,
}: ReviewTasksQueueProps) {
  const getStatusBadge = (status: ReviewTaskStatus) => {
    switch (status) {
      case 'open':
        return (
          <Badge variant="amber" size="sm" dot>
            Open
          </Badge>
        );
      case 'confirmed_same':
        return (
          <Badge variant="emerald" size="sm" dot>
            Confirmed Same
          </Badge>
        );
      case 'confirmed_different':
        return (
          <Badge variant="neutral" size="sm">
            Confirmed Different
          </Badge>
        );
      case 'dismissed':
        return (
          <Badge variant="rejected" size="sm">
            Dismissed
          </Badge>
        );
      default:
        return (
          <Badge variant="neutral" size="sm">
            {status}
          </Badge>
        );
    }
  };

  const getScoreBadge = (score: number) => {
    if (score >= 75) {
      return (
        <span className="px-2 py-0.5 rounded-full text-hd-caption font-bold bg-hd-success-background text-hd-success dark:bg-hd-success-background dark:text-hd-success border border-hd-success dark:border-hd-success">
          {score} / 100
        </span>
      );
    }
    if (score >= 50) {
      return (
        <span className="px-2 py-0.5 rounded-full text-hd-caption font-bold bg-hd-warning-background text-hd-warning dark:bg-hd-warning-background dark:text-hd-warning border border-hd-warning dark:border-hd-warning">
          {score} / 100
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-full text-hd-caption font-bold bg-hd-surface-muted text-hd-text-secondary dark:bg-hd-surface-muted dark:text-hd-text-secondary">
        {score} / 100
      </span>
    );
  };

  const renderSignalsSummary = (task: IdentityReviewTask) => {
    const reasons =
      typeof task.matchReason === 'object' && task.matchReason !== null ? task.matchReason : {};
    const hasSignals =
      reasons.cnicMatch ||
      reasons.phoneMatch ||
      reasons.passportMatch ||
      reasons.demographicMatch ||
      reasons.cnicConflict;

    return (
      <div className="flex flex-wrap gap-1 mt-1 text-hd-caption">
        {reasons.cnicMatch && (
          <span className="px-1.5 py-0.2 rounded bg-hd-success/15 text-hd-success dark:text-hd-success border border-hd-success/30">
            CNIC (+50)
          </span>
        )}
        {reasons.phoneMatch && (
          <span className="px-1.5 py-0.2 rounded bg-hd-success/15 text-hd-success dark:text-hd-success border border-hd-success/30">
            Phone (+25)
          </span>
        )}
        {reasons.passportMatch && (
          <span className="px-1.5 py-0.2 rounded bg-hd-info/15 text-hd-info dark:text-hd-info border border-hd-info/30">
            Passport (+30)
          </span>
        )}
        {reasons.demographicMatch && (
          <span className="px-1.5 py-0.2 rounded bg-hd-info/15 text-hd-info dark:text-hd-info border border-hd-info/30">
            Demographics (+25)
          </span>
        )}
        {reasons.cnicConflict && (
          <span className="px-1.5 py-0.2 rounded bg-hd-danger/15 text-hd-danger dark:text-hd-danger border border-hd-danger/30">
            CNIC Conflict (-50)
          </span>
        )}
        {!hasSignals && typeof task.matchReason === 'string' && task.matchReason && (
          <span className="px-1.5 py-0.2 rounded bg-hd-surface-muted/15 text-hd-text-secondary dark:text-hd-text-secondary border border-hd-border/30">
            {task.matchReason
              .split(',')
              .map((s) => formatSignal(s.trim()))
              .join(' • ')}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Controls Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 rounded-2xl bg-hd-surface dark:bg-hd-surface border border-hd-border/80 dark:border-hd-border shadow-xs">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="w-full sm:w-64">
            <SearchInput
              placeholder="Search by Patient Record Identifier or Name..."
              value={patientIdSearch}
              onChange={onPatientIdSearchChange}
            />
          </div>

          <div className="w-full sm:w-56">
            <Select
              aria-label="Filter review tasks by status"
              value={statusFilter}
              onChange={(e) => onStatusFilterChange(e.target.value as ReviewTaskStatus | 'all')}
              options={STATUS_OPTIONS}
            />
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="md"
            onClick={onRefresh}
            disabled={loading}
            leftIcon={<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>

          {canDetect && (
            <Button
              variant="primary"
              size="md"
              onClick={onOpenDetectModal}
              leftIcon={<ScanFace className="w-4 h-4 text-hd-secondary" />}
            >
              Run Duplicate Scan
            </Button>
          )}
        </div>
      </div>

      {/* Main Review Tasks Table */}
      <div className="rounded-2xl border border-hd-border dark:border-hd-border bg-hd-surface dark:bg-hd-surface overflow-hidden shadow-xs">
        {loading ? (
          <DataLoader message="Loading identity review tasks from Master Patient Index..." />
        ) : tasks.length === 0 ? (
          <div className="p-12 text-center text-hd-body-small text-hd-text-secondary dark:text-hd-text-secondary space-y-3">
            <Inbox className="w-10 h-10 text-hd-text-secondary dark:text-hd-text-secondary mx-auto" />
            <p className="font-semibold text-hd-text-secondary dark:text-hd-text-secondary">
              No identity review tasks found
            </p>
            <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary max-w-sm mx-auto">
              There are currently no duplicate review candidates matching your selected filters. Run
              a duplicate scan or clear filters.
            </p>
            {canDetect && (
              <Button
                variant="outline"
                size="sm"
                onClick={onOpenDetectModal}
                className="mt-2"
                leftIcon={<ScanFace className="w-4 h-4 text-hd-secondary" />}
              >
                Scan for Duplicates Now
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-hd-caption">
              <thead className="bg-hd-surface-muted dark:bg-hd-surface-muted/60 border-b border-hd-border dark:border-hd-border text-hd-text-secondary dark:text-hd-text-secondary uppercase tracking-wider font-bold">
                <tr>
                  <th className="py-3.5 px-4">Primary Patient Record</th>
                  <th className="py-3.5 px-2 text-center w-8"></th>
                  <th className="py-3.5 px-4">Candidate Duplicate Record</th>
                  <th className="py-3.5 px-4">Matching Signals</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Created Date</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hd-border dark:divide-hd-border">
                {tasks.map((task) => {
                  const primaryPatient = task.patient || task.primaryPatient;
                  const candidatePatient = task.candidatePatient;
                  const primaryPatientId = task.patientId || task.primaryPatientId || '';
                  const candidatePatientId = task.candidatePatientId || '';

                  const primaryCnic = primaryPatient?.identifiers?.find(
                    (i) => i.idType === 'cnic_hash'
                  )?.value;
                  const primaryPhone = primaryPatient?.identifiers?.find(
                    (i) => i.idType === 'phone'
                  )?.value;

                  const candidateCnic = candidatePatient?.identifiers?.find(
                    (i) => i.idType === 'cnic_hash'
                  )?.value;
                  const candidatePhone = candidatePatient?.identifiers?.find(
                    (i) => i.idType === 'phone'
                  )?.value;

                  return (
                    <tr
                      key={task.id}
                      className="hover:bg-hd-surface-muted/60 dark:hover:bg-hd-surface-muted/40 transition-colors"
                    >
                      {/* Primary Patient */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-0.5">
                          <p className="font-bold text-hd-body-small text-hd-primary dark:text-hd-primary-foreground">
                            {primaryPatient?.givenName} {primaryPatient?.familyName || ''}
                          </p>
                          <p className="font-mono text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary">
                            ID: {primaryPatientId}
                          </p>
                          <div className="flex flex-wrap gap-2 text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary">
                            {primaryCnic && <span>CNIC: {maskCNIC(primaryCnic)}</span>}
                            {primaryPhone && <span>Phone: {maskPhone(primaryPhone)}</span>}
                          </div>
                        </div>
                      </td>

                      {/* Divider icon */}
                      <td className="py-3.5 px-2 text-center text-hd-text-secondary">
                        <ArrowRight className="w-4 h-4 mx-auto" />
                      </td>

                      {/* Candidate Patient */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-0.5">
                          <p className="font-bold text-hd-body-small text-hd-primary dark:text-hd-primary-foreground">
                            {candidatePatient?.givenName} {candidatePatient?.familyName || ''}
                          </p>
                          <p className="font-mono text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary">
                            ID: {candidatePatientId}
                          </p>
                          <div className="flex flex-wrap gap-2 text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary">
                            {candidateCnic && <span>CNIC: {maskCNIC(candidateCnic)}</span>}
                            {candidatePhone && <span>Phone: {maskPhone(candidatePhone)}</span>}
                          </div>
                        </div>
                      </td>

                      {/* Match Score & Signals */}
                      <td className="py-3.5 px-4">
                        <div>
                          {getScoreBadge(task.matchScore)}
                          {renderSignalsSummary(task)}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {getStatusBadge(task.status)}
                      </td>

                      {/* Created */}
                      <td className="py-3.5 px-4 text-hd-text-secondary dark:text-hd-text-secondary whitespace-nowrap">
                        {formatDate(task.createdAt)}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onOpenComparison(task)}
                          leftIcon={<GitCompare className="w-3.5 h-3.5 text-hd-secondary" />}
                        >
                          {task.status === 'open' ? 'Compare & Resolve' : 'View Comparison'}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-hd-border dark:border-hd-border bg-hd-surface-muted/50 dark:bg-hd-surface-muted/50 text-hd-caption">
            <span className="text-hd-text-secondary dark:text-hd-text-secondary">
              Showing page <strong>{currentPage}</strong> of <strong>{totalPages}</strong> ({total}{' '}
              total review tasks)
            </span>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(Math.max(1, currentPage - 1))}
                disabled={currentPage <= 1 || loading}
                leftIcon={<ChevronLeft className="w-3.5 h-3.5" />}
              >
                Previous
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage >= totalPages || loading}
                rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
