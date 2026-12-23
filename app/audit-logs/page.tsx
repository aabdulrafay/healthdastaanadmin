'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { EmptyState, ErrorState, PageHeader } from '@/components/ui/States';
import { Table } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SearchInput } from '@/components/ui/SearchInput';
import { Select } from '@/components/ui/Select';
import { Modal } from '@/components/ui/Modal';
import { TableDataLoader } from '@/components/ui/DataLoader';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { getUrlIntParam, getUrlParam, syncUrlParams } from '@/lib/urlPagination';
import { useToast } from '@/hooks/useToast';
import { auditService } from '@/services/auditService';
import { AuditLog, AuditSeverity } from '@/types/audit';
import { formatDate, formatTimeAgo, formatActionCode } from '@/lib/utils';
import { maskEmail } from '@/lib/sanitizer';
import { Download, Eye, Terminal, RefreshCw } from 'lucide-react';

export default function AuditLogsPage() {
  const { success, error: toastError } = useToast();

  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [page, setPage] = useState(() => getUrlIntParam('page', 1));
  const [limit, setLimit] = useState(() => getUrlIntParam('limit', 20));
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  // Filters
  const [actionFilter, setActionFilter] = useState(() => getUrlParam('action', 'all'));
  const [severityFilter, setSeverityFilter] = useState(() => getUrlParam('severity', 'all'));
  const [searchQuery, setSearchQuery] = useState(() => getUrlParam('search', ''));

  // Selected for payload inspection
  const [inspectLog, setInspectLog] = useState<AuditLog | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    syncUrlParams({
      page,
      limit,
      action: actionFilter,
      severity: severityFilter,
      search: searchQuery,
    });
    try {
      const res = await auditService.getAuditLogs({
        page,
        limit,
        action: actionFilter,
        severity: severityFilter,
        actorSearch: searchQuery,
      });
      setLogs(res.logs);
      setTotalCount(res.total);
      setTotalPages(res.totalPages);
    } catch {
      setLoadFailed(true);
      toastError('Error', 'Failed to retrieve system audit logs');
    } finally {
      setLoading(false);
    }
  }, [page, limit, actionFilter, severityFilter, searchQuery, toastError]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const res = await auditService.getAuditLogs({
        action: actionFilter,
        severity: severityFilter,
        actorSearch: searchQuery,
      });
      setLogs(res.logs);
      setTotalCount(res.total);
      success('Logs Updated', 'Latest system activity records loaded.');
    } catch {
      toastError('Refresh Failed', 'Unable to refresh audit logs.');
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const handleExportCsv = () => {
    if (logs.length === 0) return;

    const headers = [
      'ID',
      'Timestamp',
      'Actor Name',
      'Actor Email',
      'Action',
      'Target Resource',
      'Severity',
      'Description',
    ];
    const rows = logs.map((l) => [
      l.id,
      l.timestamp,
      `"${l.actor.name}"`,
      maskEmail(l.actor.email),
      l.action,
      `"${l.targetResource}"`,
      l.severity,
      `"${l.description.replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `HealthDastaan_Audit_Logs_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    success('Audit Export Generated', 'Downloaded compliance CSV report successfully.');
  };

  const getActionBadgeVariant = (
    action: string,
    severity: AuditSeverity
  ): 'red' | 'amber' | 'emerald' | 'blue' => {
    if (severity === 'critical' || action.includes('BLOCKED') || action.includes('REJECTED')) {
      return 'red';
    }
    if (severity === 'warning' || action.includes('DISABLED') || action.includes('SUSPENDED')) {
      return 'amber';
    }
    if (action.includes('APPROVED') || action.includes('ENABLED')) {
      return 'emerald';
    }
    return 'blue';
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <PageHeader title="Activity Logs & Audit History" />
            <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary mt-0.5">
              Track security events, administrative decisions, and access history
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-hd-caption font-semibold px-3 py-1.5 rounded-lg bg-hd-surface dark:bg-hd-surface border border-hd-border dark:border-hd-border text-hd-primary dark:text-hd-info shadow-sm">
              Total Events:{' '}
              <strong className="text-hd-secondary dark:text-hd-secondary">{totalCount}</strong>
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              isLoading={isRefreshing}
              leftIcon={
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              }
              className="bg-hd-surface dark:bg-hd-surface dark:border-hd-border dark:text-hd-info dark:hover:bg-hd-surface-muted shadow-sm"
            >
              Refresh
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              leftIcon={<Download className="w-4 h-4 text-hd-primary dark:text-hd-info" />}
              className="bg-hd-surface dark:bg-hd-surface dark:border-hd-border dark:text-hd-info dark:hover:bg-hd-surface-muted shadow-sm"
            >
              Export CSV Report
            </Button>
          </div>
        </div>

        {/* Filter Surface */}
        <div className="bg-hd-surface dark:bg-hd-surface p-4 rounded-2xl border border-hd-border/80 dark:border-hd-border shadow-hd-floating space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <SearchInput
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search by actor, target resource, or event description..."
            />

            <Select
              aria-label="Filter by action type"
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              options={[
                { label: 'All Action Types', value: 'all' },
                { label: 'AUTH_LOGIN (Admin Logins)', value: 'AUTH_LOGIN' },
                { label: 'USER_BLOCKED (Account Blocks)', value: 'USER_BLOCKED' },
                { label: 'USER_SUSPENDED', value: 'USER_SUSPENDED' },
                {
                  label: 'VERIFICATION_APPROVED (Doctor Clearances)',
                  value: 'VERIFICATION_APPROVED',
                },
                { label: 'VERIFICATION_REJECTED', value: 'VERIFICATION_REJECTED' },
                { label: 'FEATURE_FLAG_DISABLED (API Outages)', value: 'FEATURE_FLAG_DISABLED' },
                { label: 'ALL_SESSIONS_REVOKED (Session Resets)', value: 'ALL_SESSIONS_REVOKED' },
                { label: 'ADMIN_CREATED', value: 'ADMIN_CREATED' },
              ]}
            />

            <Select
              aria-label="Filter by severity level"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              options={[
                { label: 'All Severity Levels', value: 'all' },
                { label: 'Critical (High Risk & Dangerous Actions)', value: 'critical' },
                { label: 'Warning (Status changes & Disables)', value: 'warning' },
                { label: 'Info (Operational routine)', value: 'info' },
              ]}
            />
          </div>
        </div>

        {/* Audit Log Table */}
        <div className="bg-hd-surface dark:bg-hd-surface rounded-2xl border border-hd-border/80 dark:border-hd-border shadow-hd-floating overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <thead className="bg-hd-background dark:bg-hd-surface-muted">
                <tr className="border-b border-hd-border/80 dark:border-hd-border text-hd-caption font-bold uppercase tracking-wider text-hd-primary dark:text-hd-info">
                  <th className="py-3.5 px-5">Timestamp</th>
                  <th className="py-3.5 px-4">Action Type</th>
                  <th className="py-3.5 px-4">Actor</th>
                  <th className="py-3.5 px-4">Target Resource</th>
                  <th className="py-3.5 px-4">Severity</th>
                  <th className="py-3.5 px-4">Event Description</th>
                  <th className="py-3.5 px-5 text-right">Details</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-hd-border dark:divide-hd-border text-hd-caption">
                {loadFailed ? (
                  <tr>
                    <td colSpan={7} className="p-hd-16">
                      <ErrorState onRetry={() => void fetchLogs()}>
                        This list could not be loaded.
                      </ErrorState>
                    </td>
                  </tr>
                ) : loading ? (
                  <TableDataLoader colSpan={7} message="Loading immutable audit log trail..." />
                ) : logs.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-12 text-center text-hd-text-secondary dark:text-hd-text-secondary"
                    >
                      <EmptyState>
                        No audit records found matching the filter parameters.
                      </EmptyState>
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => {
                    const variant = getActionBadgeVariant(log.action, log.severity);

                    return (
                      <tr
                        key={log.id}
                        className="hover:bg-hd-background/80 dark:hover:bg-hd-surface/[0.04] transition-colors group"
                      >
                        {/* Timestamp */}
                        <td className="py-3 px-5 whitespace-nowrap">
                          <p className="font-semibold text-hd-text-primary dark:text-hd-text-primary">
                            {formatDate(log.timestamp)}
                          </p>
                          <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary">
                            {formatTimeAgo(log.timestamp)}
                          </p>
                        </td>

                        {/* Action Badge */}
                        <td className="py-3 px-4 whitespace-nowrap">
                          <Badge variant={variant} size="sm">
                            {formatActionCode(log.action)}
                          </Badge>
                        </td>

                        {/* Actor */}
                        <td className="py-3 px-4 whitespace-nowrap">
                          <p className="font-bold text-hd-text-primary dark:text-hd-text-primary">
                            {log.actor.name}
                          </p>
                          <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary">
                            {maskEmail(log.actor.email)}
                          </p>
                          <p className="text-hd-caption font-mono text-hd-text-secondary dark:text-hd-text-secondary">
                            IP: {log.actor.ipAddress}
                          </p>
                        </td>

                        {/* Target Resource */}
                        <td className="py-3 px-4">
                          <code className="text-hd-caption font-mono px-2 py-0.5 rounded bg-hd-surface-muted dark:bg-hd-surface-muted text-hd-primary dark:text-hd-info border border-hd-border dark:border-hd-border">
                            {log.targetResource}
                          </code>
                        </td>

                        {/* Severity */}
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 text-hd-caption font-bold uppercase tracking-wider ${
                              log.severity === 'critical'
                                ? 'text-hd-danger dark:text-hd-danger'
                                : log.severity === 'warning'
                                  ? 'text-hd-warning dark:text-hd-warning'
                                  : 'text-hd-success dark:text-hd-success'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                log.severity === 'critical'
                                  ? 'bg-hd-danger dark:bg-hd-danger'
                                  : log.severity === 'warning'
                                    ? 'bg-hd-warning dark:bg-hd-warning'
                                    : 'bg-hd-success dark:bg-hd-success'
                              }`}
                            />
                            {log.severity}
                          </span>
                        </td>

                        {/* Description */}
                        <td className="py-3 px-4 max-w-xs truncate text-hd-text-secondary dark:text-hd-text-secondary">
                          {log.action === 'VERIFICATION_APPROVED' &&
                          !log.description.toLowerCase().includes('approved by')
                            ? `${log.description} — Approved by ${log.actor.name || 'Name not set'}`
                            : log.description}
                        </td>

                        {/* Details Modal Trigger */}
                        <td className="py-3 px-5 text-right whitespace-nowrap">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="px-2 text-hd-primary dark:text-hd-info hover:bg-hd-surface-muted dark:hover:bg-hd-surface/10"
                            onClick={() => setInspectLog(log)}
                            title="Inspect Raw JSON Metadata"
                            aria-label="Inspect audit record"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </Table>
          </div>
          <PaginationBar
            page={page}
            limit={limit}
            total={totalCount}
            totalPages={totalPages}
            loading={loading}
            onPageChange={setPage}
            onLimitChange={(next) => {
              setLimit(next);
              setPage(1);
            }}
          />
        </div>

        {/* Audit Details Modal */}
        {inspectLog && (
          <Modal
            isOpen={!!inspectLog}
            onClose={() => setInspectLog(null)}
            title="Audit Event Cryptographic Record"
            subtitle={`Event ID: ${inspectLog.id}`}
            maxWidth="xl"
            footer={
              <Button variant="outline" size="sm" onClick={() => setInspectLog(null)}>
                Dismiss
              </Button>
            }
          >
            <div className="space-y-4 text-hd-caption">
              <div className="p-4 rounded-xl bg-hd-background dark:bg-hd-surface-muted border border-hd-border dark:border-hd-border space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-hd-body-small text-hd-primary dark:text-hd-info">
                    {inspectLog.action}
                  </span>
                  <Badge variant={getActionBadgeVariant(inspectLog.action, inspectLog.severity)}>
                    {inspectLog.severity.toUpperCase()}
                  </Badge>
                </div>
                <p className="text-hd-body-small text-hd-text-primary dark:text-hd-text-primary leading-relaxed">
                  {inspectLog.description}
                </p>
                <div className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary pt-1">
                  Recorded at: <strong>{formatDate(inspectLog.timestamp)}</strong>
                </div>
              </div>

              {/* Actor & Host details */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-hd-surface-muted dark:bg-hd-surface-muted border border-hd-border dark:border-hd-border space-y-1">
                  <span className="text-hd-text-secondary dark:text-hd-text-secondary block">
                    Actor Identity
                  </span>
                  <p className="font-bold text-hd-text-primary dark:text-hd-text-primary">
                    {inspectLog.actor.name}
                  </p>
                  <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary">
                    {inspectLog.actor.email}
                  </p>
                  <p className="text-hd-caption text-hd-secondary dark:text-hd-secondary font-semibold">
                    {inspectLog.actor.role}
                  </p>
                </div>

                <div className="p-3 rounded-lg bg-hd-surface-muted dark:bg-hd-surface-muted border border-hd-border dark:border-hd-border space-y-1">
                  <span className="text-hd-text-secondary dark:text-hd-text-secondary block">
                    Network Origin
                  </span>
                  <p className="font-mono font-bold text-hd-primary dark:text-hd-info">
                    IP: {inspectLog.actor.ipAddress}
                  </p>
                  <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary truncate">
                    UA: {inspectLog.actor.userAgent || 'Clinical Client Console'}
                  </p>
                </div>
              </div>

              {/* Raw JSON Payload */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-hd-text-secondary">
                  <Terminal className="w-3.5 h-3.5 text-hd-secondary" />
                  <span>Metadata JSON Payload</span>
                </div>
                <pre className="p-3.5 rounded-xl bg-hd-surface-muted text-hd-success font-mono text-hd-caption overflow-x-auto max-h-48 border border-hd-border">
                  {JSON.stringify(
                    {
                      id: inspectLog.id,
                      action: inspectLog.action,
                      actor: inspectLog.actor,
                      targetResource: inspectLog.targetResource,
                      metadata: inspectLog.metadata || {},
                    },
                    null,
                    2
                  )}
                </pre>
              </div>
            </div>
          </Modal>
        )}
      </div>
    </AdminLayout>
  );
}
