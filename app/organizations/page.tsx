'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { maskPhone } from '@/lib/sanitizer';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { EmptyState, ErrorState, PageHeader } from '@/components/ui/States';
import { Table } from '@/components/ui/Table';
import { StatusChip } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SearchInput } from '@/components/ui/SearchInput';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Modal } from '@/components/ui/Modal';
import { DataLoader } from '@/components/ui/DataLoader';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { getUrlIntParam, getUrlParam, syncUrlParams } from '@/lib/urlPagination';
import { useToast } from '@/hooks/useToast';
import { organizationService } from '@/services/organizationService';
import { Organization, OrganizationStatus, OrganizationType } from '@/types/organization';
import { formatDate, formatTimeAgo, formatUserFacingError } from '@/lib/utils';
import {
  Building2,
  ShieldCheck,
  AlertTriangle,
  Clock,
  Eye,
  Users,
  Key,
  Mail,
  Phone,
  MapPin,
  RefreshCw,
  Ban,
} from 'lucide-react';

export default function OrganizationsPage() {
  const { success, error: toastError } = useToast();

  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [page, setPage] = useState(() => getUrlIntParam('page', 1));
  const [limit, setLimit] = useState(() => getUrlIntParam('limit', 20));
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [statusTab, setStatusTab] = useState<OrganizationStatus | 'all'>(
    () => getUrlParam('status', 'pending') as OrganizationStatus | 'all'
  );
  const [typeFilter, setTypeFilter] = useState<OrganizationType | 'all'>(
    () => getUrlParam('type', 'all') as OrganizationType | 'all'
  );
  const [searchQuery, setSearchQuery] = useState(() => getUrlParam('search', ''));

  // Selected organization for inspection / review
  const [selectedOrg, setSelectedOrg] = useState<Organization | null>(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'members' | 'apiClients'>('overview');

  // Status Change Dialog (Approve / Reject / Suspend)
  const [statusChangeModalOpen, setStatusChangeModalOpen] = useState(false);
  const [targetStatus, setTargetStatus] = useState<OrganizationStatus>('verified');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [suspendClientTarget, setSuspendClientTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [clientActionLoading, setClientActionLoading] = useState<string | null>(null);

  const fetchOrganizations = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    syncUrlParams({ page, limit, status: statusTab, type: typeFilter, search: searchQuery });
    try {
      const res = await organizationService.getOrganizations({
        page,
        limit,
        status: statusTab,
        type: typeFilter,
        search: searchQuery || undefined,
      });
      setOrganizations(res.organizations);
      setTotal(res.total);
      setTotalPages(res.totalPages);
    } catch (err) {
      setLoadFailed(true);
      console.error('Failed to load organizations', err);
      toastError('Load Failed', 'Could not retrieve healthcare organizations.');
    } finally {
      setLoading(false);
    }
  }, [page, limit, statusTab, typeFilter, searchQuery, toastError]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const res = await organizationService.getOrganizations({
        status: statusTab,
        type: typeFilter,
        search: searchQuery || undefined,
      });
      setOrganizations(res.organizations);
      success('Directory Refreshed', 'Healthcare facilities have been updated.');
    } catch (err) {
      console.error('Failed to refresh organizations', err);
      toastError('Refresh Failed', 'Could not retrieve healthcare organizations.');
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    void fetchOrganizations();
  }, [fetchOrganizations]);

  // Compute metric stats
  const totalCount = organizations.length;
  const pendingCount = organizations.filter((o) => o.status === 'pending').length;
  const verifiedCount = organizations.filter((o) => o.status === 'verified').length;
  const suspendedCount = organizations.filter(
    (o) => o.status === 'suspended' || o.status === 'rejected'
  ).length;

  const handleOpenStatusModal = (org: Organization, status: OrganizationStatus) => {
    setSelectedOrg(org);
    setTargetStatus(status);
    setStatusChangeModalOpen(true);
  };

  const handleConfirmStatusChange = async (reason: string) => {
    if (!selectedOrg) return;

    setIsSubmitting(true);
    try {
      const updated = await organizationService.updateOrganizationStatus(selectedOrg.id, {
        status: targetStatus,
        reason,
      });

      setOrganizations((prev) =>
        prev.map((o) => (o.id === selectedOrg.id ? { ...o, ...updated, status: targetStatus } : o))
      );

      if (selectedOrg) {
        setSelectedOrg((prev) => (prev ? { ...prev, ...updated, status: targetStatus } : null));
      }

      success(
        'Status Updated',
        `Facility "${selectedOrg.name}" is now marked as ${targetStatus.toUpperCase()}.`
      );
      setStatusChangeModalOpen(false);
    } catch (err: unknown) {
      const msg = formatUserFacingError(
        err,
        'Failed to update facility status. Please verify facility details and try again.'
      );
      toastError('Update Failed', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInspectDetails = async (org: Organization) => {
    setSelectedOrg(org);
    setActiveTab('overview');
    setDetailModalOpen(true);

    // Fetch full organization with members and api clients
    try {
      const fullOrg = await organizationService.getOrganizationById(org.id);
      if (fullOrg) {
        setSelectedOrg(fullOrg);
        setOrganizations((prev) =>
          prev.map((o) => (o.id === fullOrg.id ? { ...o, ...fullOrg } : o))
        );
      }
    } catch (err) {
      console.error('Failed to load full organization details', err);
    }
  };

  const getTypeBadge = (typeCode: OrganizationType, isIndividual: boolean) => {
    if (isIndividual) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-hd-caption font-semibold bg-hd-secondary/15 text-hd-secondary border border-hd-secondary/30">
          Individual Practice
        </span>
      );
    }
    switch (typeCode) {
      case 'hospital':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-hd-caption font-semibold bg-hd-primary/10 text-hd-primary border border-hd-primary/20">
            Hospital
          </span>
        );
      case 'clinic':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-hd-caption font-semibold bg-hd-secondary/15 text-hd-secondary border border-hd-secondary/30">
            Clinic
          </span>
        );
      case 'laboratory':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-hd-caption font-semibold bg-hd-surface-muted/15 text-hd-success border border-hd-success/30">
            Laboratory
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-hd-caption font-semibold bg-hd-surface-muted text-hd-text-secondary border border-hd-border">
            Healthcare Facility
          </span>
        );
    }
  };

  const getStatusBadge = (status: OrganizationStatus) => (
    <StatusChip domain="Clinic/Hospital status" value={status} />
  );

  return (
    <AdminLayout pendingOrganizationsCount={pendingCount}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <PageHeader title="Healthcare Organizations & Facilities" />
            <p className="text-hd-body-small text-hd-text-secondary dark:text-hd-text-secondary mt-1">
              Verify hospitals, clinics, diagnostic centers, individual practices, and review EHR
              API clients.
            </p>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            isLoading={isRefreshing}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />}
            className="dark:bg-hd-surface dark:border-hd-border dark:text-hd-info dark:hover:bg-hd-surface-muted shadow-sm"
          >
            Refresh
          </Button>
        </div>

        {/* Telemetry Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-hd-surface dark:bg-hd-surface p-5 rounded-2xl border border-hd-border dark:border-hd-border shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-hd-caption font-semibold text-hd-text-secondary dark:text-hd-info uppercase tracking-wider">
                  Total Facilities
                </p>
                <p className="text-hd-h2 font-extrabold text-hd-primary dark:text-hd-text-primary mt-1">
                  {totalCount}
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-hd-primary/5 dark:bg-hd-primary/20 flex items-center justify-center">
                <Building2 className="w-6 h-6 text-hd-primary dark:text-hd-info" />
              </div>
            </div>
            <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary mt-3">
              Registered hospitals, clinics, and labs
            </p>
          </div>

          <div className="bg-hd-surface dark:bg-hd-surface p-5 rounded-2xl border border-hd-border dark:border-hd-border shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-hd-caption font-semibold text-hd-secondary dark:text-hd-secondary uppercase tracking-wider">
                  Pending Review
                </p>
                <p className="text-hd-h2 font-extrabold text-hd-secondary dark:text-hd-secondary mt-1">
                  {pendingCount}
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-hd-secondary/10 dark:bg-hd-secondary/20 flex items-center justify-center">
                <Clock className="w-6 h-6 text-hd-secondary dark:text-hd-secondary animate-pulse" />
              </div>
            </div>
            <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary mt-3">
              Awaiting license review
            </p>
          </div>

          <div className="bg-hd-surface dark:bg-hd-surface p-5 rounded-2xl border border-hd-border dark:border-hd-border shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-hd-caption font-semibold text-hd-success dark:text-hd-success uppercase tracking-wider">
                  Verified & Licensed
                </p>
                <p className="text-hd-h2 font-extrabold text-hd-success dark:text-hd-success mt-1">
                  {verifiedCount}
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-hd-success/10 dark:bg-hd-success/20 flex items-center justify-center">
                <ShieldCheck className="w-6 h-6 text-hd-success dark:text-hd-success" />
              </div>
            </div>
            <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary mt-3">
              Active and verified facilities
            </p>
          </div>

          <div className="bg-hd-surface dark:bg-hd-surface p-5 rounded-2xl border border-hd-border dark:border-hd-border shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-hd-caption font-semibold text-hd-danger dark:text-hd-danger uppercase tracking-wider">
                  Suspended / Rejected
                </p>
                <p className="text-hd-h2 font-extrabold text-hd-danger dark:text-hd-danger mt-1">
                  {suspendedCount}
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-hd-danger-background dark:bg-hd-danger-background/30 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-hd-danger dark:text-hd-danger" />
              </div>
            </div>
            <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary mt-3">
              Suspended or restricted facilities
            </p>
          </div>
        </div>

        {/* Filter Controls & Search */}
        <div className="bg-hd-surface dark:bg-hd-surface p-4 rounded-2xl border border-hd-border dark:border-hd-border shadow-sm flex flex-col md:flex-row gap-4 justify-between items-center">
          {/* Status Tab Pills */}
          <div
            role="tablist"
            aria-label="Organization status filter"
            className="flex flex-wrap items-center gap-1.5 p-1 bg-hd-background dark:bg-hd-surface-muted rounded-xl border border-hd-border dark:border-hd-border text-hd-caption w-full md:w-auto"
          >
            {(['pending', 'verified', 'suspended', 'rejected', 'all'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={statusTab === tab}
                onClick={() => setStatusTab(tab)}
                className={`min-h-hd-target px-3 py-1.5 rounded-lg font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hd-focus-ring ${
                  statusTab === tab
                    ? 'bg-hd-surface dark:bg-hd-info-background text-hd-primary dark:text-hd-text-primary shadow-sm'
                    : 'text-hd-text-secondary dark:text-hd-info hover:text-hd-primary dark:hover:text-hd-primary-foreground'
                }`}
              >
                {tab === 'pending'
                  ? 'Awaiting approval'
                  : tab === 'all'
                    ? 'All Facilities'
                    : tab.charAt(0).toUpperCase() + tab.slice(1)}
                {tab === 'pending' && pendingCount > 0 && (
                  <span className="ml-1.5 px-1.5 py-0.2 rounded-full bg-hd-secondary text-hd-secondary-foreground text-hd-caption">
                    {pendingCount}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            {/* Type selector */}
            <select
              aria-label="Filter by facility type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as OrganizationType | 'all')}
              className="min-h-hd-target px-3 py-2 rounded-hd-field border border-hd-border dark:border-hd-border text-hd-caption font-semibold text-hd-primary dark:text-hd-text-primary bg-hd-surface dark:bg-hd-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hd-focus-ring"
            >
              <option value="all">All Facility Types</option>
              <option value="hospital">Hospitals</option>
              <option value="clinic">Clinics</option>
              <option value="laboratory">Laboratories</option>
              <option value="other">Other Facilities</option>
            </select>

            {/* Search Input */}
            <div className="w-full sm:w-64">
              <SearchInput
                placeholder="Search facility name, reg #..."
                value={searchQuery}
                onChange={setSearchQuery}
              />
            </div>
          </div>
        </div>

        {/* Organizations Table */}
        <div className="bg-hd-surface dark:bg-hd-surface rounded-2xl border border-hd-border dark:border-hd-border shadow-sm overflow-hidden transition-colors">
          {loadFailed ? (
            <ErrorState onRetry={() => void fetchOrganizations()}>
              This list could not be loaded.
            </ErrorState>
          ) : loading ? (
            <DataLoader message="Loading organization directory..." />
          ) : organizations.length === 0 ? (
            <div className="p-12 text-center text-hd-text-secondary dark:text-hd-text-secondary space-y-3">
              <Building2 className="w-12 h-12 mx-auto text-hd-text-secondary dark:text-hd-text-secondary" />
              <p className="text-hd-body font-bold text-hd-primary dark:text-hd-text-primary">
                No Organizations Found
              </p>
              <EmptyState>
                No healthcare organizations match the current filter criteria.
              </EmptyState>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <thead className="bg-hd-background dark:bg-hd-surface-muted">
                  <tr className="border-b border-hd-border dark:border-hd-border text-hd-caption font-bold text-hd-primary dark:text-hd-info uppercase tracking-wider">
                    <th className="py-3.5 px-4 sm:px-6">Facility Details</th>
                    <th className="py-3.5 px-4">Type & Registration</th>
                    <th className="py-3.5 px-4">Contact & Location</th>
                    <th className="py-3.5 px-4 text-center">Members / APIs</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 sm:px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hd-border dark:divide-hd-border text-hd-body-small">
                  {organizations.map((org) => (
                    <tr
                      key={org.id}
                      className="hover:bg-hd-background/70 dark:hover:bg-hd-surface/[0.04] transition-colors"
                    >
                      <td className="py-4 px-4 sm:px-6">
                        <div className="font-bold text-hd-primary dark:text-hd-text-primary">
                          {org.name}
                        </div>
                        <div className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary mt-0.5">
                          Registered {formatTimeAgo(org.createdAt)}
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <div className="space-y-1">
                          <div>{getTypeBadge(org.typeCode, org.isIndividual)}</div>
                          {org.registrationNumber && (
                            <div className="text-hd-caption font-mono text-hd-text-secondary dark:text-hd-text-secondary">
                              Reg: {org.registrationNumber}
                            </div>
                          )}
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <div className="space-y-0.5 text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary">
                          {org.officialEmail && (
                            <div className="flex items-center gap-1.5">
                              <Mail className="w-3.5 h-3.5 text-hd-text-secondary dark:text-hd-text-secondary shrink-0" />
                              <span className="truncate max-w-[180px]">{org.officialEmail}</span>
                            </div>
                          )}
                          {org.phone && (
                            <div className="flex items-center gap-1.5 font-mono">
                              <Phone className="w-3.5 h-3.5 text-hd-text-secondary dark:text-hd-text-secondary shrink-0" />
                              <span>{maskPhone(org.phone)}</span>
                            </div>
                          )}
                          {org.address && (
                            <div className="flex items-center gap-1.5 text-hd-text-secondary dark:text-hd-text-secondary truncate max-w-[200px]">
                              <MapPin className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">{org.address}</span>
                            </div>
                          )}
                        </div>
                      </td>

                      <td className="py-4 px-4 text-center">
                        <div className="inline-flex items-center gap-3 text-hd-caption font-semibold text-hd-text-secondary dark:text-hd-text-secondary">
                          <span
                            className="inline-flex items-center gap-1"
                            title="Organization Staff Members"
                          >
                            <Users className="w-3.5 h-3.5 text-hd-secondary dark:text-hd-secondary" />
                            {org.membersCount ?? org.members?.length ?? 0}
                          </span>
                          <span
                            className="inline-flex items-center gap-1"
                            title="OAuth2 API Clients"
                          >
                            <Key className="w-3.5 h-3.5 text-hd-primary dark:text-hd-info" />
                            {org.apiClientsCount ?? org.apiClients?.length ?? 0}
                          </span>
                        </div>
                      </td>

                      <td className="py-4 px-4">{getStatusBadge(org.status)}</td>

                      <td className="py-4 px-4 sm:px-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => void handleInspectDetails(org)}
                            title="Inspect Details"
                            className="text-hd-primary dark:text-hd-info hover:bg-hd-surface-muted dark:hover:bg-hd-surface/10"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>

                          {org.status === 'pending' && (
                            <>
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => handleOpenStatusModal(org, 'verified')}
                                className="bg-hd-success hover:bg-hd-success/90 text-hd-primary-foreground font-bold"
                              >
                                Approve
                              </Button>
                              <Button
                                variant="danger"
                                size="sm"
                                onClick={() => handleOpenStatusModal(org, 'rejected')}
                              >
                                Reject
                              </Button>
                            </>
                          )}

                          {org.status === 'verified' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-hd-warning dark:text-hd-warning hover:bg-hd-warning-background dark:hover:bg-hd-warning-background/40"
                              onClick={() => handleOpenStatusModal(org, 'suspended')}
                              title="Suspend Facility"
                            >
                              <Ban className="w-4 h-4" />
                            </Button>
                          )}

                          {org.status === 'suspended' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenStatusModal(org, 'verified')}
                              className="text-hd-success border-hd-success/30"
                            >
                              Re-activate
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          )}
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

        {/* Detailed Organization Inspection Modal */}
        {selectedOrg && (
          <Modal
            isOpen={detailModalOpen}
            onClose={() => setDetailModalOpen(false)}
            title={selectedOrg.name}
            maxWidth="lg"
          >
            <div className="space-y-6">
              {/* Top Banner with Type and Status */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-hd-background dark:bg-hd-surface-muted border border-hd-border dark:border-hd-border">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-hd-primary text-hd-primary-foreground flex items-center justify-center">
                    <Building2 className="w-5 h-5 text-hd-secondary" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-hd-primary dark:text-hd-text-primary">
                      {selectedOrg.name}
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                      {getTypeBadge(selectedOrg.typeCode, selectedOrg.isIndividual)}
                      <span className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary">
                        ID: <span className="font-mono">{selectedOrg.id}</span>
                      </span>
                    </div>
                  </div>
                </div>
                <div>{getStatusBadge(selectedOrg.status)}</div>
              </div>

              {/* Tab Navigation */}
              <div className="flex border-b border-hd-border dark:border-hd-border text-hd-caption font-bold text-hd-text-secondary dark:text-hd-info">
                <button
                  onClick={() => setActiveTab('overview')}
                  className={`pb-2.5 px-4 border-b-2 transition-colors ${
                    activeTab === 'overview'
                      ? 'border-hd-primary dark:border-hd-secondary text-hd-primary dark:text-hd-secondary'
                      : 'border-transparent text-hd-text-secondary hover:text-hd-text-secondary dark:text-hd-text-secondary dark:hover:text-hd-primary-foreground'
                  }`}
                >
                  Facility Overview
                </button>
                <button
                  onClick={() => setActiveTab('members')}
                  className={`pb-2.5 px-4 border-b-2 transition-colors ${
                    activeTab === 'members'
                      ? 'border-hd-primary dark:border-hd-secondary text-hd-primary dark:text-hd-secondary'
                      : 'border-transparent text-hd-text-secondary hover:text-hd-text-secondary dark:text-hd-text-secondary dark:hover:text-hd-primary-foreground'
                  }`}
                >
                  Staff Members ({selectedOrg.members?.length ?? selectedOrg.membersCount ?? 0})
                </button>
                <button
                  onClick={() => setActiveTab('apiClients')}
                  className={`pb-2.5 px-4 border-b-2 transition-colors ${
                    activeTab === 'apiClients'
                      ? 'border-hd-primary dark:border-hd-secondary text-hd-primary dark:text-hd-secondary'
                      : 'border-transparent text-hd-text-secondary hover:text-hd-text-secondary dark:text-hd-text-secondary dark:hover:text-hd-primary-foreground'
                  }`}
                >
                  OAuth2 API Clients (
                  {selectedOrg.apiClients?.length ?? selectedOrg.apiClientsCount ?? 0})
                </button>
              </div>

              {/* Tab 1: Overview */}
              {activeTab === 'overview' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-hd-caption">
                    <div className="p-3.5 rounded-xl bg-hd-surface-muted dark:bg-hd-surface-muted border border-hd-border dark:border-hd-border">
                      <span className="text-hd-text-secondary dark:text-hd-text-secondary block">
                        Registration / Licensing #
                      </span>
                      <span className="font-bold font-mono text-hd-primary dark:text-hd-info mt-0.5 block">
                        {selectedOrg.registrationNumber || 'Not provided'}
                      </span>
                    </div>

                    <div className="p-3.5 rounded-xl bg-hd-surface-muted dark:bg-hd-surface-muted border border-hd-border dark:border-hd-border">
                      <span className="text-hd-text-secondary dark:text-hd-text-secondary block">
                        Official Contact Email
                      </span>
                      <span className="font-bold text-hd-primary dark:text-hd-info mt-0.5 block">
                        {selectedOrg.officialEmail || 'Not provided'}
                      </span>
                    </div>

                    <div className="p-3.5 rounded-xl bg-hd-surface-muted dark:bg-hd-surface-muted border border-hd-border dark:border-hd-border">
                      <span className="text-hd-text-secondary dark:text-hd-text-secondary block">
                        Official Telephone
                      </span>
                      <span className="font-bold font-mono text-hd-primary dark:text-hd-info mt-0.5 block">
                        {maskPhone(selectedOrg.phone) || 'Not provided'}
                      </span>
                    </div>

                    <div className="p-3.5 rounded-xl bg-hd-surface-muted dark:bg-hd-surface-muted border border-hd-border dark:border-hd-border">
                      <span className="text-hd-text-secondary dark:text-hd-text-secondary block">
                        Registration Date
                      </span>
                      <span className="font-bold text-hd-primary dark:text-hd-info mt-0.5 block">
                        {formatDate(selectedOrg.createdAt)}
                      </span>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-hd-surface-muted dark:bg-hd-surface-muted border border-hd-border dark:border-hd-border text-hd-caption">
                    <span className="text-hd-text-secondary dark:text-hd-text-secondary block">
                      Physical Address / Headquarters
                    </span>
                    <span className="font-medium text-hd-primary dark:text-hd-text-primary mt-0.5 block leading-relaxed">
                      {selectedOrg.address || 'No physical address specified.'}
                    </span>
                  </div>

                  {selectedOrg.rejectionReason && (
                    <div className="p-3.5 rounded-xl bg-hd-danger-background dark:bg-hd-danger-background/40 border border-hd-danger dark:border-hd-danger/50 text-hd-caption">
                      <span className="font-bold text-hd-danger dark:text-hd-danger block">
                        Rejection / Suspension Reason
                      </span>
                      <p className="text-hd-danger dark:text-hd-danger mt-1">
                        {selectedOrg.rejectionReason}
                      </p>
                    </div>
                  )}

                  <div className="pt-4 border-t border-hd-border dark:border-hd-border flex items-center justify-between">
                    <span className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary">
                      Quick Administrative Actions:
                    </span>
                    <div className="flex items-center gap-2">
                      {selectedOrg.status !== 'verified' && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setDetailModalOpen(false);
                            handleOpenStatusModal(selectedOrg, 'verified');
                          }}
                          className="bg-hd-success text-hd-primary-foreground"
                        >
                          Approve Facility
                        </Button>
                      )}
                      {selectedOrg.status !== 'rejected' && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => {
                            setDetailModalOpen(false);
                            handleOpenStatusModal(selectedOrg, 'rejected');
                          }}
                        >
                          Reject
                        </Button>
                      )}
                      {selectedOrg.status === 'verified' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setDetailModalOpen(false);
                            handleOpenStatusModal(selectedOrg, 'suspended');
                          }}
                          className="text-hd-warning border-hd-warning"
                        >
                          Suspend
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 2: Members */}
              {activeTab === 'members' && (
                <div className="space-y-3">
                  {!selectedOrg.members || selectedOrg.members.length === 0 ? (
                    <div className="p-8 text-center text-hd-text-secondary text-hd-caption">
                      <EmptyState>No linked staff members found for this facility.</EmptyState>
                    </div>
                  ) : (
                    <div className="divide-y divide-hd-border border border-hd-border rounded-xl overflow-hidden">
                      {selectedOrg.members.map((member) => (
                        <div
                          key={member.id}
                          className="p-3.5 flex items-center justify-between text-hd-caption hover:bg-hd-surface-muted"
                        >
                          <div className="space-y-0.5">
                            <span className="font-bold text-hd-primary">{member.fullName}</span>
                            <div className="text-hd-text-secondary flex items-center gap-2">
                              <span>{member.email || 'No email'}</span>
                              {member.phone && <span>• {maskPhone(member.phone)}</span>}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-full text-hd-caption font-bold uppercase tracking-wider ${
                                member.staffRole === 'owner'
                                  ? 'bg-hd-primary text-hd-primary-foreground'
                                  : member.staffRole === 'admin'
                                    ? 'bg-hd-secondary/15 text-hd-secondary'
                                    : 'bg-hd-surface-muted text-hd-text-secondary'
                              }`}
                            >
                              {member.staffRole}
                            </span>
                            <span
                              className={`w-2 h-2 rounded-full ${
                                member.status === 'active' ? 'bg-hd-success' : 'bg-hd-surface-muted'
                              }`}
                              title={member.status}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 3: OAuth2 API Clients */}
              {activeTab === 'apiClients' && (
                <div className="space-y-3">
                  {!selectedOrg.apiClients || selectedOrg.apiClients.length === 0 ? (
                    <div className="p-8 text-center text-hd-text-secondary text-hd-caption">
                      <EmptyState>
                        No OAuth2 machine-to-machine API clients generated by this facility.
                      </EmptyState>
                    </div>
                  ) : (
                    <div className="divide-y divide-hd-border border border-hd-border rounded-xl overflow-hidden">
                      {selectedOrg.apiClients.map((client) => (
                        <div
                          key={client.id}
                          className="p-3.5 flex items-center justify-between gap-3 text-hd-caption hover:bg-hd-surface-muted"
                        >
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-hd-primary">{client.name}</span>
                              {client.isRevoked || client.status === 'revoked' ? (
                                <span className="px-2 py-0.2 rounded-full bg-hd-danger-background text-hd-danger text-hd-caption font-bold">
                                  Revoked
                                </span>
                              ) : client.status === 'suspended' ? (
                                <span className="px-2 py-0.2 rounded-full bg-hd-warning-background text-hd-warning text-hd-caption font-bold">
                                  Suspended
                                </span>
                              ) : (
                                <span className="px-2 py-0.2 rounded-full bg-hd-success-background text-hd-success text-hd-caption font-bold">
                                  Active
                                </span>
                              )}
                            </div>
                            <p className="font-mono text-hd-text-secondary text-hd-caption">
                              Client ID: {client.clientId}
                            </p>
                            {client.status === 'suspended' && client.suspendedReason && (
                              <p className="text-hd-warning text-hd-caption">
                                Reason: {client.suspendedReason}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-hd-text-secondary text-hd-caption hidden sm:inline">
                              Created {formatDate(client.createdAt)}
                            </span>
                            {client.status === 'active' && !client.isRevoked && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="text-hd-warning border-hd-warning"
                                disabled={clientActionLoading === client.id}
                                onClick={() =>
                                  setSuspendClientTarget({ id: client.id, name: client.name })
                                }
                              >
                                Suspend
                              </Button>
                            )}
                            {client.status === 'suspended' && !client.isRevoked && (
                              <Button
                                variant="secondary"
                                size="sm"
                                disabled={clientActionLoading === client.id}
                                onClick={async () => {
                                  setClientActionLoading(client.id);
                                  try {
                                    await organizationService.restoreApiClient(client.id);
                                    const refreshed = await organizationService.getOrganizationById(
                                      selectedOrg.id
                                    );
                                    setSelectedOrg(refreshed);
                                    success(
                                      'API Client Restored',
                                      `${client.name} is active again.`
                                    );
                                  } catch (err) {
                                    toastError(
                                      'Restore Failed',
                                      formatUserFacingError(err, 'Could not restore API client.')
                                    );
                                  } finally {
                                    setClientActionLoading(null);
                                  }
                                }}
                              >
                                Restore
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </Modal>
        )}

        {/* Status Change Confirmation Modal */}
        {selectedOrg && (
          <ConfirmDialog
            isOpen={statusChangeModalOpen}
            onClose={() => setStatusChangeModalOpen(false)}
            onConfirm={handleConfirmStatusChange}
            title={'Change organization status to ' + targetStatus}
            description={
              targetStatus === 'verified'
                ? 'Approving this facility enables authorized organization members to use the platform.'
                : targetStatus === 'rejected'
                  ? 'Rejecting this registration prevents the facility from activating.'
                  : 'Suspending this facility disables its API tokens and clinical access.'
            }
            confirmLabel={'Confirm ' + targetStatus}
            type={targetStatus === 'verified' ? 'info' : 'danger'}
            requireReason
            isLoading={isSubmitting}
          />
        )}

        {selectedOrg && suspendClientTarget && (
          <ConfirmDialog
            isOpen={true}
            onClose={() => setSuspendClientTarget(null)}
            onConfirm={async (reason?: string) => {
              if (!reason?.trim()) return;
              setClientActionLoading(suspendClientTarget.id);
              try {
                await organizationService.suspendApiClient(suspendClientTarget.id, reason.trim());
                const refreshed = await organizationService.getOrganizationById(selectedOrg.id);
                setSelectedOrg(refreshed);
                setSuspendClientTarget(null);
                success(
                  'API Client Suspended',
                  `${suspendClientTarget.name} tokens are now blocked.`
                );
              } catch (err) {
                toastError(
                  'Suspend Failed',
                  formatUserFacingError(err, 'Could not suspend API client.')
                );
              } finally {
                setClientActionLoading(null);
              }
            }}
            title={`Suspend API Client (${suspendClientTarget.name})`}
            description="Suspending this API client immediately rejects all existing and future OAuth2 tokens until restored."
            confirmLabel="Suspend API Client"
            type="danger"
            requireReason
            isLoading={clientActionLoading === suspendClientTarget.id}
          />
        )}
      </div>
    </AdminLayout>
  );
}
