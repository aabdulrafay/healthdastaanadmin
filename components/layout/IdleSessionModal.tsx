'use client';

import React, { useCallback } from 'react';
import { Clock } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { SessionStatusResponse, useIdleTimeout } from '@/hooks/useIdleTimeout';
import { apiClient } from '@/services/apiClient';
import { storage } from '@/lib/storage';

export function IdleSessionModal() {
  const { isAuthenticated, forceLocalClearAndRedirect, logout } = useAuth();

  const fetchSessionStatus = useCallback(
    () =>
      apiClient<SessionStatusResponse>('/auth/session', {
        method: 'GET',
        background: true,
        timeoutMs: 10_000,
      }),
    []
  );

  const pingActivity = useCallback(
    () => apiClient('/auth/me', { method: 'GET', timeoutMs: 10_000 }),
    []
  );

  const handleSignOut = useCallback(
    (reason: 'idle' | 'logout') => {
      storage.clearAll();
      const target = reason === 'idle' ? '/login?reason=idle' : '/login';
      if (forceLocalClearAndRedirect) {
        void forceLocalClearAndRedirect(target);
      } else {
        void logout().finally(() => {
          if (typeof window !== 'undefined') window.location.replace(target);
        });
      }
    },
    [forceLocalClearAndRedirect, logout]
  );

  const { warningSeconds, stayBusy, staySignedIn, signOutNow } = useIdleTimeout({
    enabled: isAuthenticated,
    fetchSessionStatus,
    pingActivity,
    onSignOut: handleSignOut,
  });

  if (warningSeconds === null) return null;

  return (
    <Modal
      isOpen
      onClose={() => {
        if (!stayBusy) void staySignedIn();
      }}
      title="Session expiring soon"
      subtitle="15-minute administrative inactivity safeguard"
      maxWidth="md"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={signOutNow} disabled={stayBusy}>
            Sign out now
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => void staySignedIn()}
            isLoading={stayBusy}
          >
            Stay signed in
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3">
        <Clock className="w-5 h-5 text-hd-warning shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-hd-body-small text-hd-text-primary dark:text-hd-text-primary">
          For security, administrative sessions end after 15 minutes without activity. You will be
          signed out in <strong>{warningSeconds}</strong> seconds.
        </p>
      </div>
    </Modal>
  );
}
