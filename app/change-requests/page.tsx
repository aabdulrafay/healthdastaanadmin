'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { RoleGuard } from '@/components/layout/RoleGuard';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Select';
import { SearchInput } from '@/components/ui/SearchInput';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Table } from '@/components/ui/Table';
import { TableDataLoader } from '@/components/ui/DataLoader';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { getUrlIntParam, getUrlParam, syncUrlParams } from '@/lib/urlPagination';
import { EmptyState, ErrorState, PageHeader } from '@/components/ui/States';
import { useToast } from '@/hooks/useToast';
import {
  changeRequestService,
  type ProfileChangeRequestItem,
} from '@/services/changeRequestService';
import { getErrorReferenceLabel, getUserFacingErrorMessage } from '@/lib/errorMessage';
import { formatDate, formatTimeAgo } from '@/lib/utils';
import { CheckCircle2, Eye, FileText, RefreshCw, XCircle } from 'lucide-react';

const IDENTITY_FIELD_KEYS = new Set(['identity_number', 'cnic', 'national_id', 'passport']);

function formatOldValueDisplay(item: ProfileChangeRequestItem): string {
  if (IDENTITY_FIELD_KEYS.has(item.field.toLowerCase())) {
    return item.oldValue
      ? '*****-*******-* (Masked identity value)'
      : 'Masked for identity privacy';
  }
  return item.oldValue || 'Stored on verified profile';
}

function formatNewValueDisplay(item: ProfileChangeRequestItem): string {
  if (IDENTITY_FIELD_KEYS.has(item.field.toLowerCase())) {
    return item.valueProvided ? 'Protected value submitted (masked in queue)' : 'Not provided';
  }
  return item.newValue || (item.valueProvided ? 'Value submitted' : 'Not provided');
}

export default function ChangeRequestsPage() {
  const { success, error: toastError } = useToast();

  const [requests, setRequests] = useState<ProfileChangeRequestItem[]>([]);
  const [page, setPage] = useState(() => getUrlIntParam('page', 1));
  const [limit, setLimit] = useState(() => getUrlIntParam('limit', 20));
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadErrorRef, setLoadErrorRef] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [roleFilter, setRoleFilter] = useState(() => getUrlParam('role', 'all'));
  const [fieldFilter, setFieldFilter] = useState(() => getUrlParam('field', 'all'));
  const [searchQuery, setSearchQuery] = useState(() => getUrlParam('search', ''));

  const [selected, setSelected] = useState<ProfileChangeRequestItem | null>(null);
  const [confirmDecision, setConfirmDecision] = useState<{
    action: 'approve' | 'reject';
    item: ProfileChangeRequestItem;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadRequests = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setLoadError(null);
      setLoadErrorRef(null);
      syncUrlParams({ page, limit, role: roleFilter, field: fieldFilter, search: searchQuery });
      try {
        const res = await changeRequestService.getPendingRequestsPaged(page, limit, isRefresh);
        setRequests(res.items);
        setTotal(res.total);
        setTotalPages(res.totalPages);
      } catch (err) {
        setLoadError(getUserFacingErrorMessage(err));
        setLoadErrorRef(getErrorReferenceLabel(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, limit, roleFilter, fieldFilter, searchQuery]
  );

  useEffect(() => {
    void loadRequests(false);
    const intervalId = setInterval(() => {
      void loadRequests(true);
    }, 60_000);
    return () => clearInterval(intervalId);
  }, [loadRequests]);

  const fieldOptions = useMemo(() => {
    const unique = Array.from(new Set(requests.map((r) => r.field))).sort();
    return [{ label: 'All Fields', value: 'all' }, ...unique.map((f) => ({ label: f, value: f }))];
  }, [requests]);

  const filteredRequests = useMemo(() => {
    return requests.filter((item) => {
      if (roleFilter !== 'all' && item.role !== roleFilter) return false;
      if (fieldFilter !== 'all' && item.field !== fieldFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          item.field.toLowerCase().includes(q) ||
          item.reason.toLowerCase().includes(q) ||
          (item.newValue || '').toLowerCase().includes(q) ||
          item.role.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [requests, roleFilter, fieldFilter, searchQuery]);

  const handleConfirmDecision = async (note: string) => {
    if (!confirmDecision) return;
    setSubmitting(true);
    try {
      if (confirmDecision.action === 'approve') {
        await changeRequestService.approveRequest(confirmDecision.item.id, note);
        success('Change Request Approved', `Updated ${confirmDecision.item.field}.`);
      } else {
        await changeRequestService.rejectRequest(confirmDecision.item.id, note);
        success('Change Request Rejected', `Rejected request for ${confirmDecision.item.field}.`);
      }
      setRequests((prev) => prev.filter((r) => r.id !== confirmDecision.item.id));
      setConfirmDecision(null);
      setSelected(null);
    } catch (err) {
      const ref = getErrorReferenceLabel(err);
      const msg = getUserFacingErrorMessage(err);
      toastError('Decision Failed', ref ? `${msg} (${ref})` : msg);
    } finally {
      setSubmitting(false);
    }
  };

  const supportingDocUrl =
    selected?.practitionerId && selected?.supportingCredentialId
      ? `/api/proxy/admin/practitioners/${encodeURIComponent(selected.practitionerId)}/credentials/${encodeURIComponent(selected.supportingCredentialId)}`
      : null;

  return (
    <AdminLayout>
      <RoleGuard allowedRoles={['verification_admin', 'super_admin']}>
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <PageHeader title="Profile Change Requests" />
              <p className="text-hd-caption text-hd-text-secondary mt-0.5">
                Review verified identity, licensing, and qualification modification requests.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadRequests(true)}
              isLoading={refreshing}
              leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />}
            >
              Refresh Queue
            </Button>
          </div>

          <div className="bg-hd-surface p-4 rounded-2xl border border-hd-border shadow-hd-floating grid grid-cols-1 md:grid-cols-3 gap-3">
            <SearchInput
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search field, reason, or proposed value..."
            />
            <Select
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              options={[
                { label: 'All Roles', value: 'all' },
                { label: 'Practitioner', value: 'practitioner' },
                { label: 'Organization Staff', value: 'org_staff' },
                { label: 'Patient', value: 'patient' },
              ]}
            />
            <Select
              aria-label="Filter by field"
              value={fieldFilter}
              onChange={(e) => setFieldFilter(e.target.value)}
              options={fieldOptions}
            />
          </div>

          <div className="bg-hd-surface rounded-2xl border border-hd-border shadow-hd-floating overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                <thead className="bg-hd-background dark:bg-hd-surface-muted">
                  <tr className="border-b border-hd-border text-hd-caption font-bold uppercase tracking-wider text-hd-primary dark:text-hd-info">
                    <th className="py-3.5 px-5">Submitted</th>
                    <th className="py-3.5 px-4">Role</th>
                    <th className="py-3.5 px-4">Field</th>
                    <th className="py-3.5 px-4">Proposed Value</th>
                    <th className="py-3.5 px-4">Reason</th>
                    <th className="py-3.5 px-5 text-right">Review</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hd-border text-hd-caption">
                  {loadError ? (
                    <tr>
                      <td colSpan={6} className="p-hd-16">
                        <ErrorState onRetry={() => void loadRequests(false)}>
                          <>
                            <span className="block">{loadError}</span>
                            {loadErrorRef && (
                              <span className="block text-hd-caption opacity-90">
                                {loadErrorRef}
                              </span>
                            )}
                          </>
                        </ErrorState>
                      </td>
                    </tr>
                  ) : loading ? (
                    <TableDataLoader colSpan={6} message="Loading profile change requests..." />
                  ) : filteredRequests.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-hd-16">
                        <EmptyState>
                          No pending profile change requests match the filters.
                        </EmptyState>
                      </td>
                    </tr>
                  ) : (
                    filteredRequests.map((item) => (
                      <tr key={item.id} className="hover:bg-hd-background/70">
                        <td className="py-3.5 px-5 whitespace-nowrap">
                          <p className="font-semibold text-hd-text-primary">
                            {formatDate(item.createdAt)}
                          </p>
                          <p className="text-hd-text-secondary">{formatTimeAgo(item.createdAt)}</p>
                        </td>
                        <td className="py-3.5 px-4">
                          <Badge variant="blue" size="sm">
                            {item.role}
                          </Badge>
                        </td>
                        <td className="py-3.5 px-4 font-mono font-semibold text-hd-primary dark:text-hd-info">
                          {item.field}
                        </td>
                        <td className="py-3.5 px-4 text-hd-text-primary">
                          {formatNewValueDisplay(item)}
                        </td>
                        <td className="py-3.5 px-4 max-w-xs truncate text-hd-text-secondary">
                          {item.reason}
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelected(item)}
                            leftIcon={<Eye className="w-3.5 h-3.5" />}
                          >
                            Review
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </Table>
            </div>
            <PaginationBar
              page={page}
              limit={limit}
              total={total}
              totalPages={totalPages}
              loading={loading}
              onPageChange={setPage}
              onLimitChange={(next) => {
                setLimit(next);
                setPage(1);
              }}
            />
          </div>

          {selected && (
            <Modal
              isOpen
              onClose={() => setSelected(null)}
              title={`Review Change Request: ${selected.field}`}
              subtitle={`Submitted by ${selected.role} on ${formatDate(selected.createdAt)}`}
              maxWidth="lg"
              footer={
                <div className="flex flex-wrap items-center justify-between w-full gap-2">
                  <Button variant="outline" size="sm" onClick={() => setSelected(null)}>
                    Close
                  </Button>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="danger"
                      size="sm"
                      leftIcon={<XCircle className="w-4 h-4" />}
                      onClick={() => setConfirmDecision({ action: 'reject', item: selected })}
                    >
                      Reject
                    </Button>
                    <Button
                      variant="success"
                      size="sm"
                      leftIcon={<CheckCircle2 className="w-4 h-4" />}
                      onClick={() => setConfirmDecision({ action: 'approve', item: selected })}
                    >
                      Approve
                    </Button>
                  </div>
                </div>
              }
            >
              <div className="space-y-4 text-hd-body-small">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl border border-hd-border bg-hd-background">
                    <p className="text-hd-caption text-hd-text-secondary">Current Value</p>
                    <p className="font-mono font-semibold text-hd-text-primary mt-1">
                      {formatOldValueDisplay(selected)}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl border border-hd-border bg-hd-background">
                    <p className="text-hd-caption text-hd-text-secondary">Requested New Value</p>
                    <p className="font-mono font-semibold text-hd-primary dark:text-hd-info mt-1">
                      {formatNewValueDisplay(selected)}
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-xl border border-hd-border bg-hd-surface">
                  <p className="text-hd-caption text-hd-text-secondary">Requester Justification</p>
                  <p className="text-hd-text-primary mt-1">{selected.reason}</p>
                </div>

                {(supportingDocUrl ||
                  selected.supportingDocumentId ||
                  selected.supportingCredentialId) && (
                  <div className="p-3 rounded-xl border border-hd-border bg-hd-surface flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-hd-secondary" />
                      <span className="text-hd-caption font-semibold text-hd-text-primary">
                        Supporting Document attached
                      </span>
                    </div>
                    {supportingDocUrl ? (
                      <a
                        href={supportingDocUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-hd-caption font-bold text-hd-secondary hover:underline"
                      >
                        Open supporting document
                      </a>
                    ) : (
                      <span className="text-hd-caption font-mono text-hd-text-secondary">
                        Document ID:{' '}
                        {selected.supportingDocumentId || selected.supportingCredentialId}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </Modal>
          )}

          {confirmDecision && (
            <ConfirmDialog
              isOpen
              onClose={() => setConfirmDecision(null)}
              onConfirm={handleConfirmDecision}
              isLoading={submitting}
              type={confirmDecision.action === 'reject' ? 'danger' : 'warning'}
              title={
                confirmDecision.action === 'approve'
                  ? `Confirm Approval: ${confirmDecision.item.field}`
                  : `Reject Request: ${confirmDecision.item.field}`
              }
              description={
                confirmDecision.action === 'approve'
                  ? 'Approving updates the verified profile record immediately. Enter your verification note.'
                  : 'Rejecting leaves the profile unchanged and notifies the requester with your note.'
              }
              confirmLabel={
                confirmDecision.action === 'approve' ? 'Confirm Approve' : 'Confirm Reject'
              }
              requireReason
              reasonMinLength={3}
              reasonMaxLength={1000}
              reasonPlaceholder="Enter mandatory review note (at least 3 characters)..."
            />
          )}
        </div>
      </RoleGuard>
    </AdminLayout>
  );
}
