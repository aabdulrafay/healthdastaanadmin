'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState, ErrorState, LoadingSkeleton, PageHeader } from '@/components/ui/States';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { authService, type AdminSessionItem } from '@/services/authService';
import { normalizePersonName, validatePersonName } from '@/lib/validationRules';
import {
  extractFieldErrors,
  getErrorReferenceLabel,
  getUserFacingErrorMessage,
} from '@/lib/errorMessage';
import { formatDate, formatTimeAgo } from '@/lib/utils';
import { Laptop, LogOut, RefreshCw, Save, ShieldCheck, UserCog } from 'lucide-react';

export default function MyAccountPage() {
  const { user, refreshUser } = useAuth();
  const { success, error: toastError } = useToast();

  const [fullName, setFullName] = useState(
    user?.name && user.name !== 'Name not set' ? user.name : ''
  );
  const [nameError, setNameError] = useState<string | undefined>(undefined);
  const [savingName, setSavingName] = useState(false);

  const [sessions, setSessions] = useState<AdminSessionItem[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [sessionsError, setSessionsError] = useState<string | null>(null);
  const [sessionsErrorRef, setSessionsErrorRef] = useState<string | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<AdminSessionItem | null>(null);
  const [signOutOthersOpen, setSignOutOthersOpen] = useState(false);
  const [revoking, setRevoking] = useState(false);

  useEffect(() => {
    if (user?.name) {
      setFullName(user.name === 'Name not set' ? '' : user.name);
    }
  }, [user?.name]);

  const loadSessions = useCallback(async () => {
    setLoadingSessions(true);
    setSessionsError(null);
    setSessionsErrorRef(null);
    try {
      const list = await authService.getSessions();
      setSessions(list);
    } catch (err) {
      setSessionsError(getUserFacingErrorMessage(err));
      setSessionsErrorRef(getErrorReferenceLabel(err));
    } finally {
      setLoadingSessions(false);
    }
  }, []);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  const handleSaveName = async (event: React.FormEvent) => {
    event.preventDefault();
    const validationErr = validatePersonName(fullName);
    if (validationErr) {
      setNameError(validationErr);
      return;
    }
    setNameError(undefined);
    setSavingName(true);
    try {
      const normalized = normalizePersonName(fullName);
      await authService.updateMyName(normalized);
      await refreshUser?.();
      success('Profile updated', 'Your administrator display name has been updated.');
    } catch (err) {
      const fieldErrors = extractFieldErrors(err);
      if (fieldErrors.fullName) {
        setNameError(fieldErrors.fullName);
      } else {
        const ref = getErrorReferenceLabel(err);
        toastError(
          'Update failed',
          ref ? `${getUserFacingErrorMessage(err)} (${ref})` : getUserFacingErrorMessage(err)
        );
      }
    } finally {
      setSavingName(false);
    }
  };

  const handleRevokeSession = async () => {
    if (!revokeTarget) return;
    setRevoking(true);
    try {
      await authService.revokeSession(revokeTarget.id);
      setSessions((prev) => prev.filter((item) => item.id !== revokeTarget.id));
      success('Session signed out', 'The selected session was revoked.');
      setRevokeTarget(null);
    } catch (err) {
      toastError('Error', getUserFacingErrorMessage(err));
    } finally {
      setRevoking(false);
    }
  };

  const handleSignOutOthers = async () => {
    setRevoking(true);
    try {
      await authService.signOutOtherSessions();
      setSessions((prev) => prev.filter((item) => item.current));
      success('Sessions signed out', 'All other administrator sessions were signed out.');
      setSignOutOthersOpen(false);
    } catch (err) {
      toastError('Error', getUserFacingErrorMessage(err));
    } finally {
      setRevoking(false);
    }
  };

  const otherSessionsCount = sessions.filter((s) => !s.current).length;

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-4xl">
        <PageHeader
          title="My Account"
          action={
            <Link
              href="/security"
              className="inline-flex min-h-hd-target items-center gap-2 rounded-hd-field border border-hd-border bg-hd-surface px-4 text-hd-label text-hd-text-primary hover:bg-hd-surface-muted transition-colors"
            >
              <ShieldCheck className="w-4 h-4 text-hd-secondary" />
              MFA & Security Settings
            </Link>
          }
        />

        <section
          aria-labelledby="my-profile-heading"
          className="bg-hd-surface dark:bg-hd-surface rounded-2xl border border-hd-border p-6 shadow-hd-floating space-y-4"
        >
          <div className="flex items-center gap-2">
            <UserCog className="w-5 h-5 text-hd-secondary" />
            <h2
              id="my-profile-heading"
              className="text-hd-h3 font-bold text-hd-primary dark:text-hd-text-primary"
            >
              Administrator Identity
            </h2>
          </div>

          <form onSubmit={handleSaveName} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                id="my-account-fullName"
                label="Full Name"
                placeholder="e.g. Ayesha Khan"
                value={fullName}
                error={nameError}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (nameError) setNameError(undefined);
                }}
                helperText="2 to 100 letters; displayed in header, admin list, and audit history."
                required
              />
              <Input label="Work Email" value={user?.email || ''} readOnly disabled />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-hd-caption text-hd-text-secondary">
                Role:{' '}
                <strong className="text-hd-text-primary capitalize">
                  {user?.role.replace('_', ' ')}
                </strong>
                {user?.department ? ` • ${user.department}` : ''}
              </div>
              <Button type="submit" isLoading={savingName} leftIcon={<Save className="w-4 h-4" />}>
                Save Name
              </Button>
            </div>
          </form>
        </section>

        <section
          aria-labelledby="active-sessions-heading"
          className="bg-hd-surface dark:bg-hd-surface rounded-2xl border border-hd-border p-6 shadow-hd-floating space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Laptop className="w-5 h-5 text-hd-secondary" />
              <div>
                <h2
                  id="active-sessions-heading"
                  className="text-hd-h3 font-bold text-hd-primary dark:text-hd-text-primary"
                >
                  Active Sessions
                </h2>
                <p className="text-hd-caption text-hd-text-secondary">
                  Review your signed-in browsers or revoke access everywhere else.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => void loadSessions()}
                isLoading={loadingSessions}
                leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
              >
                Refresh
              </Button>
              {otherSessionsCount > 0 && (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => setSignOutOthersOpen(true)}
                  leftIcon={<LogOut className="w-3.5 h-3.5" />}
                >
                  Sign out everywhere else
                </Button>
              )}
            </div>
          </div>

          {loadingSessions ? (
            <LoadingSkeleton />
          ) : sessionsError ? (
            <ErrorState onRetry={() => void loadSessions()}>
              <>
                <span className="block">{sessionsError}</span>
                {sessionsErrorRef && (
                  <span className="block text-hd-caption opacity-90">{sessionsErrorRef}</span>
                )}
              </>
            </ErrorState>
          ) : sessions.length === 0 ? (
            <EmptyState>No active sessions returned.</EmptyState>
          ) : (
            <ul className="divide-y divide-hd-border rounded-xl border border-hd-border overflow-hidden">
              {sessions.map((session) => (
                <li
                  key={session.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4 bg-hd-surface"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-hd-body-small text-hd-text-primary">
                        {session.device || 'Browser Session'}
                      </span>
                      {session.current && (
                        <Badge variant="active" size="sm">
                          Current session
                        </Badge>
                      )}
                    </div>
                    <p className="text-hd-caption text-hd-text-secondary">
                      Signed in {formatDate(session.createdAt)} • Last active{' '}
                      {formatTimeAgo(session.lastActiveAt)}
                    </p>
                  </div>
                  {!session.current && (
                    <Button variant="outline" size="sm" onClick={() => setRevokeTarget(session)}>
                      Sign out
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <ConfirmDialog
          isOpen={!!revokeTarget}
          onClose={() => setRevokeTarget(null)}
          onConfirm={handleRevokeSession}
          title="Sign Out Session"
          description={`Revoke the administrative session for ${revokeTarget?.device || 'this browser'}?`}
          confirmLabel="Sign out"
          type="danger"
          isLoading={revoking}
        />

        <ConfirmDialog
          isOpen={signOutOthersOpen}
          onClose={() => setSignOutOthersOpen(false)}
          onConfirm={handleSignOutOthers}
          title="Sign Out Everywhere Else"
          description="Terminate all other active administrative sessions on other devices? Your current session will stay signed in."
          confirmLabel="Sign out everywhere else"
          type="danger"
          isLoading={revoking}
        />
      </div>
    </AdminLayout>
  );
}
