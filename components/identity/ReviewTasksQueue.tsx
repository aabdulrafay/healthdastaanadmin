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
        <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700">
          {score} / 100
        </span>
      );
    }
    if (score >= 50) {
      return (
        <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
          {score} / 100
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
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
      <div className="flex flex-wrap gap-1 mt-1 text-[10px]">
        {reasons.cnicMatch && (
          <span className="px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
            CNIC (+50)
          </span>
        )}
        {reasons.phoneMatch && (
          <span className="px-1.5 py-0.2 rounded bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-500/30">
            Phone (+25)
          </span>
        )}
        {reasons.passportMatch && (
          <span className="px-1.5 py-0.2 rounded bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30">
            Passport (+30)
          </span>
        )}
        {reasons.demographicMatch && (
          <span className="px-1.5 py-0.2 rounded bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30">
            Demographics (+25)
          </span>
        )}
        {reasons.cnicConflict && (
          <span className="px-1.5 py-0.2 rounded bg-red-500/15 text-red-700 dark:text-red-300 border border-red-500/30">
            CNIC Conflict (-50)
          </span>
        )}
        {!hasSignals && typeof task.matchReason === 'string' && task.matchReason && (
          <span className="px-1.5 py-0.2 rounded bg-slate-500/15 text-slate-700 dark:text-slate-300 border border-slate-500/30">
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
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-[#111C2A] border border-slate-200/80 dark:border-slate-800 shadow-xs">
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
              leftIcon={<ScanFace className="w-4 h-4 text-[#0ED2B0]" />}
            >
              Run Duplicate Scan
            </Button>
          )}
        </div>
      </div>

      {/* Main Review Tasks Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2A] overflow-hidden shadow-xs">
        {loading ? (
          <DataLoader message="Loading identity review tasks from Master Patient Index..." />
        ) : tasks.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500 dark:text-slate-400 space-y-3">
            <Inbox className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="font-semibold text-slate-700 dark:text-slate-300">
              No identity review tasks found
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              There are currently no duplicate review candidates matching your selected filters. Run
              a duplicate scan or clear filters.
            </p>
            {canDetect && (
              <Button
                variant="outline"
                size="sm"
                onClick={onOpenDetectModal}
                className="mt-2"
                leftIcon={<ScanFace className="w-4 h-4 text-[#00A896]" />}
              >
                Scan for Duplicates Now
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 uppercase tracking-wider font-bold">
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
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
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
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      {/* Primary Patient */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-0.5">
                          <p className="font-bold text-sm text-[#002654] dark:text-white">
                            {primaryPatient?.givenName} {primaryPatient?.familyName || ''}
                          </p>
                          <p className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                            ID: {primaryPatientId}
                          </p>
                          <div className="flex flex-wrap gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                            {primaryCnic && <span>CNIC: {maskCNIC(primaryCnic)}</span>}
                            {primaryPhone && <span>Phone: {maskPhone(primaryPhone)}</span>}
                          </div>
                        </div>
                      </td>

                      {/* Divider icon */}
                      <td className="py-3.5 px-2 text-center text-slate-400">
                        <ArrowRight className="w-4 h-4 mx-auto" />
                      </td>

                      {/* Candidate Patient */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-0.5">
                          <p className="font-bold text-sm text-[#002654] dark:text-white">
                            {candidatePatient?.givenName} {candidatePatient?.familyName || ''}
                          </p>
                          <p className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                            ID: {candidatePatientId}
                          </p>
                          <div className="flex flex-wrap gap-2 text-[11px] text-slate-600 dark:text-slate-300">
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
                      <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {formatDate(task.createdAt)}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onOpenComparison(task)}
                          leftIcon={<GitCompare className="w-3.5 h-3.5 text-[#00A896]" />}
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
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-xs">
            <span className="text-slate-500 dark:text-slate-400">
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
