'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState, LoadingSkeleton, PageHeader } from '@/components/ui/States';
import { useAuth } from '@/hooks/useAuth';
import { apiClient } from '@/services/apiClient';

const metrics = [
  { title: 'Total Registered Users', href: '/users', query: '/admin/users?limit=1' },
  {
    title: 'Pending Doctor Verifications',
    href: '/verification',
    query: '/admin/practitioners?verificationStatus=pending&limit=1',
  },
  { title: 'Healthcare Facilities', href: '/organizations', query: '/admin/organizations?limit=1' },
  {
    title: 'Pending Organizations',
    href: '/organizations',
    query: '/admin/organizations?status=pending&limit=1',
  },
  { title: 'Audit Events', href: '/audit-logs', query: '/admin/audit-logs?limit=1' },
];

export default function DashboardPage() {
  const { user, canAccessRoute } = useAuth();
  const [totals, setTotals] = useState<Record<string, number>>({});
  const [state, setState] = useState<'loading' | 'error' | 'ready'>('loading');

  const load = useCallback(async () => {
    setState('loading');
    try {
      const entries = await Promise.all(
        metrics
          .filter(({ href }) => canAccessRoute(href))
          .map(async ({ query }) => {
            const result = await apiClient<{ meta?: { total?: number } }>(query);
            const total = result.meta?.total;
            if (typeof total !== 'number' || !Number.isSafeInteger(total) || total < 0) {
              throw new Error('Dashboard response did not include a valid total.');
            }
            return [query, total] as const;
          })
      );
      setTotals(Object.fromEntries(entries));
      setState('ready');
    } catch {
      setState('error');
    }
  }, [canAccessRoute]);

  useEffect(() => {
    if (user) void load();
  }, [load, user]);

  return (
    <AdminLayout
      pendingVerificationsCount={totals[metrics[1].query]}
      pendingOrganizationsCount={totals[metrics[3].query]}
    >
      <div className="space-y-hd-24">
        <PageHeader
          title="Dashboard"
          action={
            <Button variant="outline" onClick={() => void load()} disabled={state === 'loading'}>
              Refresh data
            </Button>
          }
        />
        {state === 'loading' && <LoadingSkeleton />}
        {state === 'error' && (
          <ErrorState onRetry={() => void load()}>Dashboard totals could not be loaded.</ErrorState>
        )}
        {state === 'ready' &&
          (Object.keys(totals).length === 0 ? (
            <EmptyState>No dashboard totals are available for your role.</EmptyState>
          ) : (
            <div className="grid gap-hd-16 sm:grid-cols-2 lg:grid-cols-3">
              {metrics
                .filter(({ query }) => query in totals)
                .map(({ title, href, query }) => (
                  <Link
                    key={query}
                    href={href}
                    className="rounded-hd-large border border-hd-border bg-hd-surface p-hd-16 shadow-hd-raised hover:bg-hd-surface-muted"
                  >
                    <h2 className="text-hd-label">{title}</h2>
                    <p className="text-hd-h2">{totals[query].toLocaleString('en-GB')}</p>
                  </Link>
                ))}
            </div>
          ))}
      </div>
    </AdminLayout>
  );
}
