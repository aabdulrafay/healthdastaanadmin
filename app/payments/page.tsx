'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { RoleGuard } from '@/components/layout/RoleGuard';
import { Button } from '@/components/ui/Button';
import { Badge, StatusChip } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { SearchInput } from '@/components/ui/SearchInput';
import { Table } from '@/components/ui/Table';
import { TableDataLoader } from '@/components/ui/DataLoader';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { getUrlIntParam, getUrlParam, syncUrlParams } from '@/lib/urlPagination';
import { EmptyState, ErrorState, PageHeader } from '@/components/ui/States';
import { paymentService, type AdminPaymentSummary } from '@/services/paymentService';
import { getErrorReferenceLabel, getUserFacingErrorMessage } from '@/lib/errorMessage';
import { formatDate } from '@/lib/utils';
import { CreditCard, ExternalLink, RefreshCw } from 'lucide-react';

function formatPkrFromMinor(amountMinor: number): string {
  const major = Math.round(amountMinor / 100);
  return `Rs ${major.toLocaleString('en-PK')}`;
}

function toKarachiDateKey(isoString: string | null): string {
  if (!isoString) return '';
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Karachi',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    return '';
  }
}

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<AdminPaymentSummary[]>([]);
  const [page, setPage] = useState(() => getUrlIntParam('page', 1));
  const [limit, setLimit] = useState(() => getUrlIntParam('limit', 20));
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadErrorRef, setLoadErrorRef] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState(() => getUrlParam('status', 'all'));
  const [methodFilter, setMethodFilter] = useState(() => getUrlParam('method', 'all'));
  const [dateFilter, setDateFilter] = useState(() => getUrlParam('date', ''));
  const [searchQuery, setSearchQuery] = useState(() => getUrlParam('search', ''));

  const loadPayments = useCallback(
    async (background = false) => {
      if (background) setRefreshing(true);
      else setLoading(true);
      setLoadError(null);
      setLoadErrorRef(null);
      syncUrlParams({
        page,
        limit,
        status: statusFilter,
        method: methodFilter,
        date: dateFilter,
        search: searchQuery,
      });
      try {
        const res = await paymentService.getPayments(page, limit, background);
        setPayments(res.items);
        setTotal(res.meta.total);
        setTotalPages(res.meta.totalPages);
      } catch (err) {
        setLoadError(getUserFacingErrorMessage(err));
        setLoadErrorRef(getErrorReferenceLabel(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, limit, statusFilter, methodFilter, dateFilter, searchQuery]
  );

  useEffect(() => {
    void loadPayments(false);
    const intervalId = setInterval(() => {
      void loadPayments(true);
    }, 60_000);
    return () => clearInterval(intervalId);
  }, [loadPayments]);

  const filteredPayments = useMemo(() => {
    return payments.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (methodFilter !== 'all' && item.method !== methodFilter) return false;
      if (dateFilter) {
        const itemDate = toKarachiDateKey(item.paidAt);
        if (itemDate !== dateFilter) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          item.id.toLowerCase().includes(q) ||
          item.appointmentId.toLowerCase().includes(q) ||
          (item.checkoutReference || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [payments, statusFilter, methodFilter, dateFilter, searchQuery]);

  return (
    <AdminLayout>
      <RoleGuard allowedRoles={['super_admin', 'support_admin', 'compliance_admin']}>
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-2.5">
              <CreditCard className="w-5 h-5 text-hd-secondary mt-1" />
              <div>
                <PageHeader title="Appointment Payments (Read-Only)" />
                <p className="text-hd-caption text-hd-text-secondary mt-0.5">
                  Test-mode online checkout and pay-at-clinic audit records ({total} total).
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadPayments(true)}
              isLoading={refreshing}
              leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />}
            >
              Refresh
            </Button>
          </div>

          <div className="bg-hd-surface p-4 rounded-2xl border border-hd-border shadow-hd-floating grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
            <SearchInput
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search appointment ID or checkout ref..."
            />
            <Select
              label="Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { label: 'All Statuses', value: 'all' },
                { label: 'Paid', value: 'paid' },
                { label: 'Pending', value: 'pending' },
                { label: 'Failed', value: 'failed' },
                { label: 'Cancelled', value: 'cancelled' },
                { label: 'Refund Pending', value: 'refund_pending' },
                { label: 'Refunded', value: 'refunded' },
              ]}
            />
            <Select
              label="Method"
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              options={[
                { label: 'All Methods', value: 'all' },
                { label: 'Online (Test Mode)', value: 'online_test' },
                { label: 'Pay at Clinic', value: 'pay_at_clinic' },
              ]}
            />
            <Input
              label="Paid Date (PKT)"
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            />
          </div>

          <div className="bg-hd-surface rounded-2xl border border-hd-border shadow-hd-floating overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                <thead className="bg-hd-background dark:bg-hd-surface-muted">
                  <tr className="border-b border-hd-border text-hd-caption font-bold uppercase tracking-wider text-hd-primary dark:text-hd-info">
                    <th className="py-3.5 px-5">Paid / Recorded (PKT)</th>
                    <th className="py-3.5 px-4">Appointment</th>
                    <th className="py-3.5 px-4">Amount</th>
                    <th className="py-3.5 px-4">Method</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-5">Reference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hd-border text-hd-caption">
                  {loadError ? (
                    <tr>
                      <td colSpan={6} className="p-hd-16">
                        <ErrorState onRetry={() => void loadPayments(false)}>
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
                    <TableDataLoader colSpan={6} message="Loading read-only payment records..." />
                  ) : filteredPayments.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-hd-16">
                        <EmptyState>No payments match the selected filters.</EmptyState>
                      </td>
                    </tr>
                  ) : (
                    filteredPayments.map((payment) => (
                      <tr key={payment.id} className="hover:bg-hd-background/70">
                        <td className="py-3.5 px-5 whitespace-nowrap text-hd-text-primary">
                          {payment.paidAt ? formatDate(payment.paidAt) : 'Not paid yet'}
                        </td>
                        <td className="py-3.5 px-4">
                          <Link
                            href={`/audit-logs?search=${encodeURIComponent(payment.appointmentId)}`}
                            className="inline-flex items-center gap-1 font-mono font-semibold text-hd-secondary hover:underline"
                          >
                            <span>{payment.appointmentId.slice(0, 8)}…</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                        </td>
                        <td className="py-3.5 px-4 font-bold text-hd-primary dark:text-hd-info">
                          {formatPkrFromMinor(payment.amountMinor)}
                        </td>
                        <td className="py-3.5 px-4">
                          <Badge variant="blue" size="sm">
                            {payment.method === 'online_test'
                              ? 'Online (Test Mode)'
                              : 'Pay at clinic'}
                          </Badge>
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusChip domain="Payment status" value={payment.status} />
                        </td>
                        <td className="py-3.5 px-5 font-mono text-hd-text-secondary">
                          {payment.checkoutReference || '—'}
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
        </div>
      </RoleGuard>
    </AdminLayout>
  );
}
