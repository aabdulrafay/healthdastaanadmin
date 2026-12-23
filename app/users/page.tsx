'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { maskEmail, maskPhone } from '@/lib/sanitizer';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { EmptyState, ErrorState, PageHeader } from '@/components/ui/States';
import { Table } from '@/components/ui/Table';
import { Badge, StatusChip } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SearchInput } from '@/components/ui/SearchInput';
import { Select } from '@/components/ui/Select';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { TableDataLoader } from '@/components/ui/DataLoader';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { getUrlIntParam, getUrlParam, syncUrlParams } from '@/lib/urlPagination';
import { useToast } from '@/hooks/useToast';
import { userService } from '@/services/userService';
import { User } from '@/types/user';
import { formatDate, formatTimeAgo, getInitials } from '@/lib/utils';
import {
  Eye,
  Ban,
  Clock,
  CheckCircle,
  KeyRound,
  ShieldAlert,
  Phone,
  Mail,
  Laptop,
  RefreshCw,
} from 'lucide-react';

export default function UserManagementPage() {
  const { success, error: toastError, info } = useToast();

  const [users, setUsers] = useState<User[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [page, setPage] = useState(() => getUrlIntParam('page', 1));
  const [limit, setLimit] = useState(() => getUrlIntParam('limit', 20));
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  // Filters
  const [searchTerm, setSearchTerm] = useState(() => getUrlParam('search', ''));
  const [roleFilter, setRoleFilter] = useState(() => getUrlParam('role', 'all'));
  const [statusFilter, setStatusFilter] = useState(() => getUrlParam('status', 'all'));
  const [verificationFilter, setVerificationFilter] = useState(() =>
    getUrlParam('verificationStatus', 'all')
  );

  // Modals
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);

  // Action dialogs
  const [actionDialog, setActionDialog] = useState<{
    isOpen: boolean;
    type: 'block' | 'suspend' | 'activate' | 'revoke_sessions';
    user: User | null;
  }>({
    isOpen: false,
    type: 'block',
    user: null,
  });
  const [isProcessingAction, setIsProcessingAction] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    syncUrlParams({
      page,
      limit,
      search: searchTerm,
      role: roleFilter,
      status: statusFilter,
      verificationStatus: verificationFilter,
    });
    try {
      const res = await userService.getUsers({
        page,
        limit,
        search: searchTerm,
        role: roleFilter,
        status: statusFilter,
        verificationStatus: verificationFilter,
      });
      setUsers(res.users);
      setTotalCount(res.total);
      setTotalPages(res.totalPages);
    } catch {
      setLoadFailed(true);
      toastError('Error', 'Failed to retrieve users list');
    } finally {
      setLoading(false);
    }
  }, [page, limit, searchTerm, roleFilter, statusFilter, verificationFilter, toastError]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const res = await userService.getUsers({
        search: searchTerm,
        role: roleFilter,
        status: statusFilter,
        verificationStatus: verificationFilter,
      });
      setUsers(res.users);
      setTotalCount(res.total);
      info('User Directory Updated', 'Latest user accounts and sessions loaded.');
    } catch {
      toastError('Refresh Failed', 'Unable to refresh user directory.');
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleOpenAction = (
    type: 'block' | 'suspend' | 'activate' | 'revoke_sessions',
    targetUser: User
  ) => {
    setActionDialog({
      isOpen: true,
      type,
      user: targetUser,
    });
  };

  const handleConfirmAction = async (reason: string) => {
    const targetUser = actionDialog.user;
    if (!targetUser) return;

    setIsProcessingAction(true);
    try {
      if (actionDialog.type === 'block') {
        const updated = await userService.updateUserStatus(targetUser.id, 'blocked', reason);
        setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
        if (selectedUser?.id === targetUser.id) setSelectedUser(updated);

        success(
          'User Blocked',
          `${targetUser.fullName} has been blocked from accessing the platform.`
        );
      } else if (actionDialog.type === 'suspend') {
        const suspendedUntil = new Date(Date.now() + 1000 * 60 * 60 * 24 * 14).toISOString(); // 14 days
        const updated = await userService.updateUserStatus(
          targetUser.id,
          'suspended',
          reason,
          suspendedUntil
        );
        setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
        if (selectedUser?.id === targetUser.id) setSelectedUser(updated);

        success('User Suspended', `${targetUser.fullName} suspended for 14 days.`);
      } else if (actionDialog.type === 'activate') {
        const updated = await userService.updateUserStatus(targetUser.id, 'active');
        setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
        if (selectedUser?.id === targetUser.id) setSelectedUser(updated);

        success('User Activated', `${targetUser.fullName} account status restored to active.`);
      } else if (actionDialog.type === 'revoke_sessions') {
        const res = await userService.revokeAllUserSessions(targetUser.id);
        const updatedUser = { ...targetUser, activeSessionsCount: 0 };
        setUsers((prev) => prev.map((u) => (u.id === targetUser.id ? updatedUser : u)));
        if (selectedUser?.id === targetUser.id) setSelectedUser(updatedUser);

        info(
          'Sessions Terminated',
          `Successfully revoked ${res.revokedCount} active login session(s) for ${targetUser.fullName}.`
        );
      }

      setActionDialog({ isOpen: false, type: 'block', user: null });
    } catch {
      toastError('Action Failed', 'Failed to execute requested user operation');
    } finally {
      setIsProcessingAction(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header & Metric Summary */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <PageHeader title="User Accounts & Sessions" />
            <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary mt-0.5">
              View and manage registered patients, doctors, and their active login sessions
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-hd-caption font-semibold px-3 py-1.5 rounded-lg bg-hd-surface dark:bg-hd-surface border border-hd-border dark:border-hd-border text-hd-primary dark:text-hd-info shadow-sm">
              Total Users:{' '}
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
              className="dark:bg-hd-surface dark:border-hd-border dark:text-hd-info dark:hover:bg-hd-surface-muted shadow-sm"
            >
              Refresh
            </Button>
          </div>
        </div>

        {/* Filter & Search Bar Surface */}
        <div className="bg-hd-surface dark:bg-hd-surface p-4 rounded-2xl border border-hd-border/80 dark:border-hd-border shadow-hd-floating space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            {/* Search Input */}
            <div className="md:col-span-1">
              <SearchInput
                value={searchTerm}
                onChange={setSearchTerm}
                placeholder="Search by name, email, medical license..."
              />
            </div>

            {/* Role Filter */}
            <div>
              <Select
                aria-label="Filter by role"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                options={[
                  { label: 'All Roles (Dual / Patient / Doctor / Admin)', value: 'all' },
                  { label: 'Dual-Role (Patient + Practitioner)', value: 'both' },
                  { label: 'Practitioners (Doctors)', value: 'practitioner' },
                  { label: 'Patients', value: 'patient' },
                  { label: 'Administrators', value: 'admin' },
                ]}
              />
            </div>

            {/* Status Filter */}
            <div>
              <Select
                aria-label="Filter by account status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                options={[
                  { label: 'All Account Statuses', value: 'all' },
                  { label: 'Active', value: 'active' },
                  { label: 'Suspended', value: 'suspended' },
                  { label: 'Blocked', value: 'blocked' },
                ]}
              />
            </div>

            {/* Verification Status Filter */}
            <div>
              <Select
                aria-label="Filter by verification status"
                value={verificationFilter}
                onChange={(e) => setVerificationFilter(e.target.value)}
                options={[
                  { label: 'All Verification States', value: 'all' },
                  { label: 'Verified Medical Doctor', value: 'verified' },
                  { label: 'Pending Verification', value: 'pending' },
                  { label: 'Unverified / Patient', value: 'unverified' },
                  { label: 'Rejected', value: 'rejected' },
                ]}
              />
            </div>
          </div>
        </div>

        {/* Users Table */}
        <div className="bg-hd-surface dark:bg-hd-surface rounded-2xl border border-hd-border/80 dark:border-hd-border shadow-hd-floating overflow-hidden transition-colors">
          <div className="overflow-x-auto">
            <Table>
              <thead className="bg-hd-background dark:bg-hd-surface-muted">
                <tr className="border-b border-hd-border/80 dark:border-hd-border text-hd-caption font-bold uppercase tracking-wider text-hd-primary dark:text-hd-info">
                  <th className="py-3.5 px-5">User & Contact</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">Verification</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Active Sessions</th>
                  <th className="py-3.5 px-4">Last Activity</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-hd-border dark:divide-hd-border text-hd-body-small">
                {loadFailed ? (
                  <tr>
                    <td colSpan={7} className="p-hd-16">
                      <ErrorState onRetry={() => void fetchUsers()}>
                        This list could not be loaded.
                      </ErrorState>
                    </td>
                  </tr>
                ) : loading ? (
                  <TableDataLoader
                    colSpan={7}
                    message="Loading user accounts and active sessions..."
                  />
                ) : users.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-12 text-center text-hd-text-secondary dark:text-hd-text-secondary text-hd-caption"
                    >
                      <EmptyState>No users match the search and filter criteria.</EmptyState>
                    </td>
                  </tr>
                ) : (
                  users.map((user) => {
                    const isBlocked = user.status === 'blocked';
                    const isSuspended = user.status === 'suspended';

                    return (
                      <tr
                        key={user.id}
                        className="hover:bg-hd-background/70 dark:hover:bg-hd-surface/[0.04] transition-colors group"
                      >
                        {/* User & Contact */}
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-hd-primary to-hd-info text-hd-primary-foreground flex items-center justify-center font-bold text-hd-caption shrink-0 shadow-sm">
                              {getInitials(user.fullName)}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-hd-text-primary dark:text-hd-text-primary truncate group-hover:text-hd-primary dark:group-hover:text-hd-info">
                                {user.fullName}
                              </p>
                              <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary truncate">
                                {maskEmail(user.email)}
                              </p>
                              {user.pmdcNumber && (
                                <p className="text-hd-caption text-hd-secondary dark:text-hd-secondary font-mono mt-0.5">
                                  PMDC: {user.pmdcNumber}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Role */}
                        <td className="py-3.5 px-4">
                          {user.role === 'admin' ? (
                            <Badge variant="role" size="sm">
                              Admin
                            </Badge>
                          ) : user.role === 'both' ? (
                            <Badge variant="cyan" size="sm">
                              Dual Role
                            </Badge>
                          ) : user.role === 'practitioner' ? (
                            <Badge variant="blue" size="sm">
                              Practitioner
                            </Badge>
                          ) : (
                            <Badge variant="neutral" size="sm">
                              Patient
                            </Badge>
                          )}
                        </td>

                        {/* Verification */}
                        <td className="py-3.5 px-4">
                          {user.verificationStatus === 'verified' ||
                          user.verificationStatus === 'pending' ||
                          user.verificationStatus === 'rejected' ? (
                            <StatusChip
                              domain="Doctor verification"
                              value={
                                user.verificationStatus === 'verified'
                                  ? 'approved'
                                  : user.verificationStatus
                              }
                            />
                          ) : (
                            <Badge variant="neutral" size="sm">
                              Standard
                            </Badge>
                          )}
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4">
                          <StatusChip domain="User status" value={user.status} />
                        </td>

                        {/* Active Sessions */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`w-2 h-2 rounded-full ${
                                user.activeSessionsCount > 0
                                  ? 'bg-hd-success dark:bg-hd-success'
                                  : 'bg-hd-surface-muted dark:bg-hd-surface-muted'
                              }`}
                            />
                            <span className="text-hd-caption font-semibold text-hd-text-primary dark:text-hd-text-primary">
                              {user.activeSessionsCount}{' '}
                              {user.activeSessionsCount === 1 ? 'session' : 'sessions'}
                            </span>
                          </div>
                        </td>

                        {/* Last Activity */}
                        <td className="py-3.5 px-4 text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary">
                          {formatTimeAgo(user.lastActiveAt)}
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* View Profile */}
                            <Button
                              variant="ghost"
                              size="sm"
                              className="px-2 text-hd-primary dark:text-hd-info hover:bg-hd-surface-muted dark:hover:bg-hd-surface/10"
                              onClick={() => {
                                setSelectedUser(user);
                                setDetailsModalOpen(true);
                              }}
                              title="View Full Profile"
                              aria-label={`View profile for ${user.fullName}`}
                            >
                              <Eye className="w-4 h-4" />
                            </Button>

                            {/* Revoke Sessions */}
                            {user.activeSessionsCount > 0 && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="px-2 text-hd-warning dark:text-hd-warning hover:bg-hd-warning-background dark:hover:bg-hd-warning-background/40"
                                onClick={() => handleOpenAction('revoke_sessions', user)}
                                title="Revoke All Active Sessions"
                                aria-label={`Revoke active sessions for ${user.fullName}`}
                              >
                                <KeyRound className="w-4 h-4" />
                              </Button>
                            )}

                            {/* Block / Unblock / Activate */}
                            {isBlocked || isSuspended ? (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="px-2 text-hd-success dark:text-hd-success hover:bg-hd-success-background dark:hover:bg-hd-success-background/40"
                                onClick={() => handleOpenAction('activate', user)}
                                title="Restore User to Active Standing"
                                aria-label={`Activate ${user.fullName}`}
                              >
                                <CheckCircle className="w-4 h-4" />
                              </Button>
                            ) : (
                              <>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="px-2 text-hd-warning dark:text-hd-warning hover:bg-hd-warning-background dark:hover:bg-hd-warning-background/40"
                                  onClick={() => handleOpenAction('suspend', user)}
                                  title="Suspend User Profile"
                                  aria-label={`Suspend ${user.fullName}`}
                                >
                                  <Clock className="w-4 h-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="px-2 text-hd-danger hover:bg-hd-danger-background"
                                  onClick={() => handleOpenAction('block', user)}
                                  title="Block User Permanently"
                                  aria-label={`Block ${user.fullName}`}
                                >
                                  <Ban className="w-4 h-4" />
                                </Button>
                              </>
                            )}
                          </div>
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

        {/* User Details Modal */}
        {selectedUser && (
          <Modal
            isOpen={detailsModalOpen}
            onClose={() => setDetailsModalOpen(false)}
            title="User Profile & Security Context"
            subtitle={`Identifier: ${selectedUser.id}`}
            maxWidth="xl"
            footer={
              <div className="flex items-center justify-between w-full">
                <div className="flex items-center gap-2">
                  {selectedUser.activeSessionsCount > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setDetailsModalOpen(false);
                        handleOpenAction('revoke_sessions', selectedUser);
                      }}
                      leftIcon={<KeyRound className="w-3.5 h-3.5 text-hd-warning" />}
                    >
                      Revoke {selectedUser.activeSessionsCount} Session(s)
                    </Button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {selectedUser.status === 'active' ? (
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => {
                        setDetailsModalOpen(false);
                        handleOpenAction('block', selectedUser);
                      }}
                      leftIcon={<Ban className="w-3.5 h-3.5" />}
                    >
                      Block User
                    </Button>
                  ) : (
                    <Button
                      variant="success"
                      size="sm"
                      onClick={() => {
                        setDetailsModalOpen(false);
                        handleOpenAction('activate', selectedUser);
                      }}
                      leftIcon={<CheckCircle className="w-3.5 h-3.5" />}
                    >
                      Activate User
                    </Button>
                  )}
                  <Button variant="outline" size="sm" onClick={() => setDetailsModalOpen(false)}>
                    Close
                  </Button>
                </div>
              </div>
            }
          >
            <div className="space-y-6">
              {/* Profile Card Header */}
              <div className="flex items-start justify-between p-4 rounded-xl bg-hd-background dark:bg-hd-surface-muted border border-hd-border dark:border-hd-border">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-hd-primary to-hd-secondary text-hd-primary-foreground flex items-center justify-center font-extrabold text-hd-body shadow-sm">
                    {getInitials(selectedUser.fullName)}
                  </div>
                  <div>
                    <h4 className="text-hd-body font-bold text-hd-primary dark:text-hd-text-primary">
                      {selectedUser.fullName}
                    </h4>
                    <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary flex items-center gap-1.5 mt-0.5">
                      <Mail className="w-3.5 h-3.5" />
                      <span>{selectedUser.email}</span>
                    </p>
                    <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary flex items-center gap-1.5 mt-0.5">
                      <Phone className="w-3.5 h-3.5" />
                      <span>{maskPhone(selectedUser.phone)}</span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1.5">
                  <StatusChip domain="User status" value={selectedUser.status} />
                  <Badge variant={selectedUser.verificationStatus}>
                    {selectedUser.verificationStatus.toUpperCase()}
                  </Badge>
                </div>
              </div>

              {/* Block/Suspension Notice */}
              {selectedUser.status === 'blocked' && (
                <div className="p-3.5 rounded-xl bg-hd-danger-background dark:bg-hd-danger-background/40 border border-hd-danger dark:border-hd-danger/50 text-hd-caption text-hd-danger dark:text-hd-danger space-y-1">
                  <p className="font-bold text-hd-danger dark:text-hd-danger flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4" />
                    <span>Account Is Currently Blocked</span>
                  </p>
                  <p className="text-hd-text-secondary dark:text-hd-text-secondary">
                    <strong>Reason:</strong> {selectedUser.blockedReason || 'Policy Violation'}
                  </p>
                  {selectedUser.blockedAt && (
                    <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary">
                      Blocked on {formatDate(selectedUser.blockedAt)}
                    </p>
                  )}
                </div>
              )}

              {selectedUser.status === 'suspended' && (
                <div className="p-3.5 rounded-xl bg-hd-warning-background dark:bg-hd-warning-background/40 border border-hd-warning dark:border-hd-warning/50 text-hd-caption text-hd-warning dark:text-hd-warning space-y-1">
                  <p className="font-bold text-hd-warning dark:text-hd-warning flex items-center gap-1.5">
                    <Clock className="w-4 h-4" />
                    <span>Account Suspended Temporarily</span>
                  </p>
                  <p className="text-hd-text-secondary dark:text-hd-text-secondary">
                    <strong>Reason:</strong> {selectedUser.suspensionReason || 'Operational Review'}
                  </p>
                  {selectedUser.suspendedUntil && (
                    <p className="text-hd-caption text-hd-warning dark:text-hd-warning font-semibold">
                      Suspended until {formatDate(selectedUser.suspendedUntil)}
                    </p>
                  )}
                </div>
              )}

              {/* Clinical & Role Metadata */}
              <div className="grid grid-cols-2 gap-4 text-hd-caption">
                <div className="p-3 rounded-lg border border-hd-border dark:border-hd-border bg-hd-surface-muted dark:bg-hd-surface-muted space-y-1">
                  <span className="text-hd-text-secondary dark:text-hd-text-secondary block">
                    Account Role
                  </span>
                  <span className="font-bold text-hd-primary dark:text-hd-info capitalize text-hd-body-small">
                    {selectedUser.role === 'both'
                      ? 'Dual Role (Doctor + Patient)'
                      : selectedUser.role}
                  </span>
                </div>

                <div className="p-3 rounded-lg border border-hd-border dark:border-hd-border bg-hd-surface-muted dark:bg-hd-surface-muted space-y-1">
                  <span className="text-hd-text-secondary dark:text-hd-text-secondary block">
                    Medical License #
                  </span>
                  <span className="font-bold text-hd-primary dark:text-hd-info font-mono text-hd-body-small">
                    {selectedUser.pmdcNumber || 'Not Applicable (Patient)'}
                  </span>
                </div>

                <div className="p-3 rounded-lg border border-hd-border dark:border-hd-border bg-hd-surface-muted dark:bg-hd-surface-muted space-y-1">
                  <span className="text-hd-text-secondary dark:text-hd-text-secondary block">
                    Medical Specialization
                  </span>
                  <span className="font-bold text-hd-secondary dark:text-hd-secondary text-hd-body-small">
                    {selectedUser.specialization || 'General / Patient'}
                  </span>
                </div>

                <div className="p-3 rounded-lg border border-hd-border dark:border-hd-border bg-hd-surface-muted dark:bg-hd-surface-muted space-y-1">
                  <span className="text-hd-text-secondary dark:text-hd-text-secondary block">
                    Registered On
                  </span>
                  <span className="font-bold text-hd-text-primary dark:text-hd-text-primary text-hd-body-small">
                    {formatDate(selectedUser.createdAt)}
                  </span>
                </div>
              </div>

              {/* Active Sessions Telemetry */}
              <div className="border border-hd-border dark:border-hd-border rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Laptop className="w-4 h-4 text-hd-primary dark:text-hd-info" />
                    <h5 className="text-hd-caption font-bold text-hd-primary dark:text-hd-text-primary uppercase tracking-wider">
                      Active Device Sessions ({selectedUser.activeSessionsCount})
                    </h5>
                  </div>
                </div>

                {selectedUser.activeSessionsCount === 0 ? (
                  <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary">
                    No active device sessions found.
                  </p>
                ) : (
                  <div className="space-y-2 text-hd-caption">
                    <div className="p-2.5 rounded-lg bg-hd-surface-muted dark:bg-hd-surface-muted border border-hd-border dark:border-hd-border flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-hd-text-primary dark:text-hd-text-primary">
                          {selectedUser.activeSessionsCount} Authorized Session
                          {selectedUser.activeSessionsCount > 1 ? 's' : ''} Active
                        </p>
                        <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary">
                          Protected by cryptographically signed refresh tokens.
                        </p>
                      </div>
                      <Badge variant="active" size="sm" dot>
                        Active
                      </Badge>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </Modal>
        )}

        {/* Dangerous Action Confirm Dialog */}
        <ConfirmDialog
          isOpen={actionDialog.isOpen}
          onClose={() => setActionDialog({ isOpen: false, type: 'block', user: null })}
          onConfirm={handleConfirmAction}
          isLoading={isProcessingAction}
          type={
            actionDialog.type === 'block'
              ? 'danger'
              : actionDialog.type === 'suspend'
                ? 'warning'
                : actionDialog.type === 'revoke_sessions'
                  ? 'warning'
                  : 'info'
          }
          title={
            actionDialog.type === 'block'
              ? `Block User: ${actionDialog.user?.fullName}`
              : actionDialog.type === 'suspend'
                ? `Suspend User: ${actionDialog.user?.fullName}`
                : actionDialog.type === 'revoke_sessions'
                  ? `Revoke Sessions: ${actionDialog.user?.fullName}`
                  : `Re-activate User: ${actionDialog.user?.fullName}`
          }
          description={
            actionDialog.type === 'block'
              ? `Are you sure you want to block ${actionDialog.user?.fullName}? This user will be immediately evicted from all active sessions and denied access to HealthDastaan services.`
              : actionDialog.type === 'suspend'
                ? `Suspending ${actionDialog.user?.fullName} will temporarily disable login and teleconsultation bookings for 14 days.`
                : actionDialog.type === 'revoke_sessions'
                  ? `This will invalidate all refresh tokens and JWT access keys for ${actionDialog.user?.fullName}. The user will be required to log in again on all devices.`
                  : `Restore ${actionDialog.user?.fullName} to active status? The user will regain access to their account immediately.`
          }
          confirmLabel={
            actionDialog.type === 'block'
              ? 'Block User'
              : actionDialog.type === 'suspend'
                ? 'Suspend User'
                : actionDialog.type === 'revoke_sessions'
                  ? 'Revoke Sessions'
                  : 'Activate User'
          }
          requireReason={['block', 'suspend', 'revoke_sessions'].includes(actionDialog.type)}
          reasonPlaceholder={
            actionDialog.type === 'block'
              ? 'e.g. Fraudulent PMDC license, abusive conduct, chargeback fraud...'
              : 'e.g. Temporary investigation into teleconsultation dispute...'
          }
        />
      </div>
    </AdminLayout>
  );
}
