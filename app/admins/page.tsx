'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { EmptyState, ErrorState, PageHeader } from '@/components/ui/States';
import { Table } from '@/components/ui/Table';
import { RoleGuard } from '@/components/layout/RoleGuard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { TableDataLoader } from '@/components/ui/DataLoader';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { getUrlIntParam, syncUrlParams } from '@/lib/urlPagination';
import { useToast } from '@/hooks/useToast';
import { useAuth } from '@/hooks/useAuth';
import { adminService } from '@/services/adminService';
import { AdminAccount, CreateAdminPayload } from '@/types/admin';
import { AdminRole } from '@/types/auth';
import { formatTimeAgo, getInitials } from '@/lib/utils';
import {
  normalizePersonName,
  validateAdminPassword,
  validateEmailAddress,
  validatePersonName,
} from '@/lib/validationRules';
import {
  extractFieldErrors,
  getErrorReferenceLabel,
  getUserFacingErrorMessage,
} from '@/lib/errorMessage';
import { UserPlus, Shield, CheckCircle, XCircle, RefreshCw, KeyRound } from 'lucide-react';

export default function AdminManagementPage() {
  const { user: currentAdmin } = useAuth();
  const { success, error: toastError, warning } = useToast();

  const [admins, setAdmins] = useState<AdminAccount[]>([]);
  const [page, setPage] = useState(() => getUrlIntParam('page', 1));
  const [limit, setLimit] = useState(() => getUrlIntParam('limit', 20));
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  // Create Admin Modal State
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newAdminForm, setNewAdminForm] = useState<CreateAdminPayload>({
    fullName: '',
    name: '',
    email: '',
    temporaryPassword: '',
    role: 'support_admin',
    department: 'Clinical Operations Support',
    privileges: ['VIEW_USERS', 'SUSPEND_USERS'],
    phoneNumber: '',
  });
  const [isSubmittingCreate, setIsSubmittingCreate] = useState(false);
  const [createErrors, setCreateErrors] = useState<Record<string, string>>({});

  // Revoke admin sessions dialog
  const [revokeTarget, setRevokeTarget] = useState<AdminAccount | null>(null);
  const [isRevokingSessions, setIsRevokingSessions] = useState(false);

  // Deactivate / Activate Dialog
  const [statusDialog, setStatusDialog] = useState<{
    isOpen: boolean;
    admin: AdminAccount | null;
    targetStatus: 'active' | 'deactivated';
  }>({
    isOpen: false,
    admin: null,
    targetStatus: 'deactivated',
  });
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchAdmins = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    syncUrlParams({ page, limit });
    try {
      const res = await adminService.getAdminsPaged(page, limit);
      setAdmins(res.items);
      setTotal(res.total);
      setTotalPages(res.totalPages);
    } catch {
      setLoadFailed(true);
      toastError('Error', 'Failed to retrieve administrative personnel roster');
    } finally {
      setLoading(false);
    }
  }, [page, limit, toastError]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const data = await adminService.getAdmins();
      setAdmins(data);
      success('Personnel Roster Updated', 'Latest administrator accounts loaded.');
    } catch {
      toastError('Refresh Failed', 'Unable to refresh administrator accounts.');
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAdmins();
  }, [fetchAdmins]);

  const generateSecurePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%^&*';
    let res = 'Admin@2026';
    for (let i = 0; i < 4; i++) {
      res += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setNewAdminForm((prev) => ({ ...prev, temporaryPassword: res }));
  };

  const handleCreateAdmin = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const rawName = newAdminForm.fullName || newAdminForm.name || '';
    const adminFullName = normalizePersonName(rawName);
    const errors: Record<string, string> = {};

    const nameErr = validatePersonName(adminFullName);
    if (nameErr) errors.fullName = nameErr;

    const emailErr = validateEmailAddress(newAdminForm.email);
    if (emailErr) errors.email = emailErr;

    const pwd = (newAdminForm.temporaryPassword || '').trim();
    const pwdErr = validateAdminPassword(pwd);
    if (pwdErr) errors.temporaryPassword = pwdErr;

    if (Object.keys(errors).length > 0) {
      setCreateErrors(errors);
      toastError('Validation failed', Object.values(errors)[0]);
      return;
    }
    setCreateErrors({});

    setIsSubmittingCreate(true);
    try {
      const created = await adminService.createAdmin(
        {
          ...newAdminForm,
          fullName: adminFullName,
          name: adminFullName,
        },
        currentAdmin?.name || 'Name not set'
      );

      setAdmins((prev) => [...prev, created]);

      success(
        'Admin Account Created',
        `${created.name} provisioned as ${created.role.replace('_', ' ').toUpperCase()}.`
      );

      setCreateModalOpen(false);
      setNewAdminForm({
        fullName: '',
        name: '',
        email: '',
        temporaryPassword: '',
        role: 'support_admin',
        department: 'Clinical Operations Support',
        privileges: ['VIEW_USERS', 'SUSPEND_USERS'],
        phoneNumber: '',
      });
    } catch (err: unknown) {
      const apiFields = extractFieldErrors(err);
      if (Object.keys(apiFields).length > 0) {
        setCreateErrors(apiFields);
      }
      const ref = getErrorReferenceLabel(err);
      const msg = getUserFacingErrorMessage(err, 'Could not create new administrator');
      toastError('Creation Failed', ref ? `${msg} (${ref})` : msg);
    } finally {
      setIsSubmittingCreate(false);
    }
  };

  const handleConfirmRevokeSessions = async (reason: string) => {
    if (!revokeTarget) return;
    setIsRevokingSessions(true);
    try {
      const res = await adminService.revokeAdminSessions(revokeTarget.id, reason);
      success(
        'Admin sessions revoked',
        `Signed out ${res.revokedCount ?? 0} active session(s) for ${revokeTarget.name}.`
      );
      setRevokeTarget(null);
    } catch (err) {
      const ref = getErrorReferenceLabel(err);
      const msg = getUserFacingErrorMessage(err);
      toastError('Revocation Failed', ref ? `${msg} (${ref})` : msg);
    } finally {
      setIsRevokingSessions(false);
    }
  };

  const handleConfirmStatusChange = async (_reason: string) => {
    const target = statusDialog.admin;
    if (!target) return;

    setIsUpdatingStatus(true);
    try {
      if (statusDialog.targetStatus === 'deactivated') {
        const updated = await adminService.deactivateAdmin(target.id);
        setAdmins((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));

        warning('Admin Deactivated', `${target.name} can no longer access the admin portal.`);
      } else {
        const updated = await adminService.activateAdmin(target.id);
        setAdmins((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));

        success('Admin Restored', `${target.name} has been reactivated.`);
      }

      setStatusDialog({ isOpen: false, admin: null, targetStatus: 'deactivated' });
    } catch {
      toastError('Error', 'Failed to update admin account status');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  return (
    <AdminLayout>
      <RoleGuard allowedRoles={['super_admin']}>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-hd-primary text-hd-primary-foreground">
                  <Shield className="w-5 h-5 text-hd-secondary" />
                </span>
                <PageHeader title="Administrator Management" />
              </div>
              <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary mt-1">
                Manage administrative accounts, access permissions, and departmental privileges.
              </p>
            </div>

            <div className="flex items-center gap-2">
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
                variant="primary"
                size="sm"
                onClick={() => setCreateModalOpen(true)}
                leftIcon={<UserPlus className="w-4 h-4" />}
              >
                Add Administrator
              </Button>
            </div>
          </div>

          {/* Admin Table */}
          <div className="bg-hd-surface dark:bg-hd-surface rounded-2xl border border-hd-border/80 dark:border-hd-border shadow-hd-floating overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                <thead className="bg-hd-background dark:bg-hd-surface-muted">
                  <tr className="border-b border-hd-border/80 dark:border-hd-border text-hd-caption font-bold uppercase tracking-wider text-hd-primary dark:text-hd-info">
                    <th className="py-3.5 px-5">Administrator</th>
                    <th className="py-3.5 px-4">Primary Role</th>
                    <th className="py-3.5 px-4">Department</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Assigned Privileges</th>
                    <th className="py-3.5 px-4">Last Login</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-hd-border dark:divide-hd-border text-hd-caption">
                  {loadFailed ? (
                    <tr>
                      <td colSpan={7} className="p-hd-16">
                        <ErrorState onRetry={() => void fetchAdmins()}>
                          This list could not be loaded.
                        </ErrorState>
                      </td>
                    </tr>
                  ) : loading ? (
                    <TableDataLoader
                      colSpan={7}
                      message="Loading administrative personnel directory..."
                    />
                  ) : admins.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-hd-16">
                        <EmptyState>No administrators found.</EmptyState>
                      </td>
                    </tr>
                  ) : (
                    admins.map((adm) => {
                      const isSuper = adm.role === 'super_admin';
                      const isDeactivated = adm.status === 'deactivated';

                      return (
                        <tr
                          key={adm.id}
                          className="hover:bg-hd-background/70 dark:hover:bg-hd-surface/[0.04] transition-colors group"
                        >
                          {/* Name & Contact */}
                          <td className="py-3.5 px-5">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-hd-primary to-hd-secondary text-hd-primary-foreground flex items-center justify-center font-bold text-hd-caption shadow-sm">
                                {getInitials(adm.name)}
                              </div>
                              <div className="min-w-0">
                                <p className="font-bold text-hd-text-primary dark:text-hd-text-primary">
                                  {adm.name}
                                </p>
                                <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary">
                                  {adm.email}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* Primary Role */}
                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-block px-2.5 py-1 rounded-full text-hd-caption font-bold capitalize ${
                                isSuper
                                  ? 'bg-hd-primary dark:bg-hd-info-background text-hd-primary-foreground'
                                  : 'bg-hd-surface-muted dark:bg-hd-secondary/15 text-hd-secondary dark:text-hd-secondary border border-hd-secondary/20 dark:border-hd-secondary/30'
                              }`}
                            >
                              {adm.role.replace('_', ' ')}
                            </span>
                          </td>

                          {/* Department */}
                          <td className="py-3.5 px-4 text-hd-text-secondary dark:text-hd-text-secondary font-medium">
                            {adm.department}
                          </td>

                          {/* Status */}
                          <td className="py-3.5 px-4">
                            <Badge variant={isDeactivated ? 'blocked' : 'active'} size="sm" dot>
                              {adm.status.toUpperCase()}
                            </Badge>
                          </td>

                          {/* Privileges */}
                          <td className="py-3.5 px-4 max-w-xs">
                            <div className="flex flex-wrap gap-1">
                              {adm.privileges.slice(0, 2).map((priv, idx) => (
                                <span
                                  key={idx}
                                  className="text-hd-caption font-mono px-2 py-0.5 rounded bg-hd-surface-muted dark:bg-hd-surface-muted text-hd-text-secondary dark:text-hd-text-secondary border border-hd-border dark:border-hd-border"
                                >
                                  {priv}
                                </span>
                              ))}
                              {adm.privileges.length > 2 && (
                                <span className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary font-semibold self-center">
                                  +{adm.privileges.length - 2} more
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Last Login */}
                          <td className="py-3.5 px-4 text-hd-text-secondary dark:text-hd-text-secondary">
                            {adm.lastLoginAt ? formatTimeAgo(adm.lastLoginAt) : 'Never'}
                          </td>

                          {/* Actions */}
                          <td className="py-3.5 px-5 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {adm.id !== currentAdmin?.id && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="px-2 text-hd-warning hover:bg-hd-warning-background/60"
                                  onClick={() => setRevokeTarget(adm)}
                                  title="Sign out admin sessions"
                                  aria-label={`Sign out sessions for ${adm.name}`}
                                >
                                  <KeyRound className="w-4 h-4" />
                                </Button>
                              )}
                              {isSuper ? (
                                <span className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary italic">
                                  Protected
                                </span>
                              ) : isDeactivated ? (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="px-2 text-hd-success dark:text-hd-success hover:bg-hd-success-background dark:hover:bg-hd-success-background/40"
                                  onClick={() =>
                                    setStatusDialog({
                                      isOpen: true,
                                      admin: adm,
                                      targetStatus: 'active',
                                    })
                                  }
                                  title="Reactivate Administrator"
                                  aria-label={`Reactivate ${adm.name}`}
                                >
                                  <CheckCircle className="w-4 h-4" />
                                </Button>
                              ) : (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="px-2 text-hd-danger dark:text-hd-danger hover:bg-hd-danger-background dark:hover:bg-hd-danger-background/40"
                                  onClick={() =>
                                    setStatusDialog({
                                      isOpen: true,
                                      admin: adm,
                                      targetStatus: 'deactivated',
                                    })
                                  }
                                  title="Deactivate Administrator"
                                  aria-label={`Deactivate ${adm.name}`}
                                >
                                  <XCircle className="w-4 h-4" />
                                </Button>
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

          {/* Create Admin Modal */}
          <Modal
            isOpen={createModalOpen}
            onClose={() => setCreateModalOpen(false)}
            title="Provision New Administrative Officer"
            subtitle="Grant platform governance privileges and departmental access"
            maxWidth="lg"
            footer={
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCreateModalOpen(false)}
                  disabled={isSubmittingCreate}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleCreateAdmin}
                  isLoading={isSubmittingCreate}
                >
                  Provision Account
                </Button>
              </>
            }
          >
            <form onSubmit={handleCreateAdmin} className="space-y-4" noValidate>
              <Input
                id="create-admin-fullName"
                label="Full Name"
                placeholder="e.g. Dr. Haris Farooq"
                value={newAdminForm.fullName || newAdminForm.name || ''}
                error={createErrors.fullName}
                onChange={(e) => {
                  setNewAdminForm({
                    ...newAdminForm,
                    fullName: e.target.value,
                    name: e.target.value,
                  });
                  if (createErrors.fullName) {
                    setCreateErrors((prev) => ({ ...prev, fullName: '' }));
                  }
                }}
                required
              />

              <Input
                id="create-admin-email"
                label="Official Work Email"
                type="email"
                placeholder="e.g. haris.verification@healthdastaan.com"
                value={newAdminForm.email}
                error={createErrors.email}
                onChange={(e) => {
                  setNewAdminForm({ ...newAdminForm, email: e.target.value });
                  if (createErrors.email) {
                    setCreateErrors((prev) => ({ ...prev, email: '' }));
                  }
                }}
                required
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Select
                  label="Administrative Role"
                  value={newAdminForm.role}
                  onChange={(e) =>
                    setNewAdminForm({ ...newAdminForm, role: e.target.value as AdminRole })
                  }
                  options={[
                    { label: 'Verification Admin (Doctor Licenses)', value: 'verification_admin' },
                    { label: 'Support Admin (User Lifecycle & Sessions)', value: 'support_admin' },
                    {
                      label: 'Compliance Admin (Audit & Data Integrity)',
                      value: 'compliance_admin',
                    },
                    {
                      label: 'API Control Admin (Feature Flags & Infrastructure)',
                      value: 'api_control_admin',
                    },
                    { label: 'Super Admin (Unrestricted Full Access)', value: 'super_admin' },
                  ]}
                />

                <Input
                  label="Department / Unit"
                  placeholder="e.g. Medical Board"
                  value={newAdminForm.department}
                  onChange={(e) => setNewAdminForm({ ...newAdminForm, department: e.target.value })}
                  required
                />
              </div>

              <div className="relative">
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="create-admin-password"
                    className="text-hd-caption font-semibold text-hd-primary"
                  >
                    Temporary One-Time Password <span className="text-hd-danger">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={generateSecurePassword}
                    className="text-hd-caption font-bold text-hd-secondary hover:underline"
                  >
                    Auto-generate
                  </button>
                </div>
                <Input
                  id="create-admin-password"
                  value={newAdminForm.temporaryPassword}
                  placeholder="e.g. AdminSecure2026!"
                  error={createErrors.temporaryPassword}
                  onChange={(e) => {
                    setNewAdminForm({ ...newAdminForm, temporaryPassword: e.target.value });
                    if (createErrors.temporaryPassword) {
                      setCreateErrors((prev) => ({ ...prev, temporaryPassword: '' }));
                    }
                  }}
                  helperText="Must be 8+ chars with uppercase, lowercase, number, and symbol."
                  required
                />
              </div>
            </form>
          </Modal>

          {/* Deactivate Confirm Dialog */}
          {statusDialog.admin && (
            <ConfirmDialog
              isOpen={statusDialog.isOpen}
              onClose={() =>
                setStatusDialog({ isOpen: false, admin: null, targetStatus: 'deactivated' })
              }
              onConfirm={handleConfirmStatusChange}
              isLoading={isUpdatingStatus}
              type={statusDialog.targetStatus === 'deactivated' ? 'danger' : 'info'}
              title={
                statusDialog.targetStatus === 'deactivated'
                  ? `Deactivate Admin: ${statusDialog.admin.name}`
                  : `Reactivate Admin: ${statusDialog.admin.name}`
              }
              description={
                statusDialog.targetStatus === 'deactivated'
                  ? `Are you sure you want to revoke administrative credentials for ${statusDialog.admin.name}? They will immediately lose access to all clinical consoles.`
                  : `Reactivate ${statusDialog.admin.name}'s administrative console privileges?`
              }
              confirmLabel={
                statusDialog.targetStatus === 'deactivated' ? 'Deactivate Admin' : 'Activate Admin'
              }
              requireReason={statusDialog.targetStatus === 'deactivated'}
              reasonPlaceholder="Mandatory reason for deactivation (e.g. Department transfer, offboarding)..."
            />
          )}

          {revokeTarget && (
            <ConfirmDialog
              isOpen={!!revokeTarget}
              onClose={() => setRevokeTarget(null)}
              onConfirm={handleConfirmRevokeSessions}
              isLoading={isRevokingSessions}
              type="danger"
              title={`Sign Out Sessions: ${revokeTarget.name}`}
              description={`Revoke all active sessions for ${revokeTarget.name} (${revokeTarget.email})? They must sign in with MFA again.`}
              confirmLabel="Revoke All Sessions"
              requireReason
              reasonMinLength={1}
              reasonMaxLength={500}
              reasonPlaceholder="Enter mandatory operational or security reason..."
            />
          )}
        </div>
      </RoleGuard>
    </AdminLayout>
  );
}
