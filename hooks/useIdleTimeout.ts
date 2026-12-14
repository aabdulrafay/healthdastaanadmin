'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from '@/services/apiClient';

export const ADMIN_IDLE_POLL_INTERVAL_MS = 30_000;
export const ADMIN_WARNING_THRESHOLD_SECONDS = 60;
export const ADMIN_BROADCAST_CHANNEL = 'hd_admin_session_sync';

export interface SessionStatusResponse {
  remainingSeconds: number;
  idleRemainingSeconds: number | null;
  maxAgeRemainingSeconds: number | null;
}

export function resolveEffectiveRemainingSeconds(
  status: SessionStatusResponse | null
): number | null {
  if (!status || typeof status !== 'object') return null;
  if (typeof status.idleRemainingSeconds === 'number') return status.idleRemainingSeconds;
  if (typeof status.remainingSeconds === 'number') return status.remainingSeconds;
  return null;
}

export function broadcastAdminSessionEvent(type: 'activity' | 'logout' | 'idle_logout'): void {
  if (typeof BroadcastChannel === 'undefined') return;
  try {
    const channel = new BroadcastChannel(ADMIN_BROADCAST_CHANNEL);
    channel.postMessage({ type, at: Date.now() });
    channel.close();
  } catch {
    // Ignore restricted context errors
  }
}

export interface UseIdleTimeoutOptions {
  enabled: boolean;
  pollIntervalMs?: number;
  warningThresholdSeconds?: number;
  fetchSessionStatus: () => Promise<SessionStatusResponse>;
  pingActivity: () => Promise<unknown>;
  onSignOut: (reason: 'idle' | 'logout', shouldBroadcast: boolean) => void;
}

export function useIdleTimeout({
  enabled,
  pollIntervalMs = ADMIN_IDLE_POLL_INTERVAL_MS,
  warningThresholdSeconds = ADMIN_WARNING_THRESHOLD_SECONDS,
  fetchSessionStatus,
  pingActivity,
  onSignOut,
}: UseIdleTimeoutOptions) {
  const [warningSeconds, setWarningSeconds] = useState<number | null>(null);
  const [stayBusy, setStayBusy] = useState(false);
  const signedOutRef = useRef(false);

  const triggerSignOut = useCallback(
    (reason: 'idle' | 'logout', shouldBroadcast: boolean) => {
      if (signedOutRef.current) return;
      signedOutRef.current = true;
      setWarningSeconds(null);
      if (shouldBroadcast) {
        broadcastAdminSessionEvent(reason === 'idle' ? 'idle_logout' : 'logout');
      }
      onSignOut(reason, shouldBroadcast);
    },
    [onSignOut]
  );

  const checkSession = useCallback(async () => {
    if (!enabled || signedOutRef.current) return;
    try {
      const status = await fetchSessionStatus();
      const remaining = resolveEffectiveRemainingSeconds(status);
      if (remaining !== null && remaining <= 0) {
        triggerSignOut('idle', true);
        return;
      }
      if (remaining !== null && remaining <= warningThresholdSeconds) {
        setWarningSeconds(Math.ceil(remaining));
      } else if (remaining !== null) {
        setWarningSeconds(null);
      }
    } catch (err) {
      const errorCode =
        err instanceof ApiError ? err.errorCode : (err as { errorCode?: string })?.errorCode;
      if (errorCode === 'SESSION_IDLE_TIMEOUT' || errorCode === 'SESSION_EXPIRED') {
        triggerSignOut('idle', true);
      }
    }
  }, [enabled, fetchSessionStatus, triggerSignOut, warningThresholdSeconds]);

  useEffect(() => {
    if (!enabled) return;

    const pollId = setInterval(() => {
      void checkSession();
    }, pollIntervalMs);

    const onSessionExpired = () => {
      triggerSignOut('idle', true);
    };
    window.addEventListener('hd:admin-session-expired', onSessionExpired);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        channel = new BroadcastChannel(ADMIN_BROADCAST_CHANNEL);
        channel.onmessage = (event: MessageEvent<{ type?: string }>) => {
          if (event.data?.type === 'idle_logout') {
            triggerSignOut('idle', false);
          } else if (event.data?.type === 'logout') {
            triggerSignOut('logout', false);
          } else if (event.data?.type === 'activity') {
            setWarningSeconds(null);
          }
        };
      } catch {
        channel = null;
      }
    }

    return () => {
      clearInterval(pollId);
      window.removeEventListener('hd:admin-session-expired', onSessionExpired);
      if (channel) channel.close();
    };
  }, [checkSession, enabled, pollIntervalMs, triggerSignOut]);

  useEffect(() => {
    if (!enabled || warningSeconds === null) return;
    const countdownId = setInterval(() => {
      setWarningSeconds((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          triggerSignOut('idle', true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(countdownId);
  }, [enabled, triggerSignOut, warningSeconds]);

  const staySignedIn = useCallback(async () => {
    setStayBusy(true);
    try {
      await pingActivity();
      setWarningSeconds(null);
      broadcastAdminSessionEvent('activity');
    } catch (err) {
      const errorCode =
        err instanceof ApiError ? err.errorCode : (err as { errorCode?: string })?.errorCode;
      if (errorCode === 'SESSION_IDLE_TIMEOUT' || errorCode === 'SESSION_EXPIRED') {
        triggerSignOut('idle', true);
      }
    } finally {
      setStayBusy(false);
    }
  }, [pingActivity, triggerSignOut]);

  return {
    warningSeconds,
    stayBusy,
    staySignedIn,
    signOutNow: () => triggerSignOut('logout', true),
    checkSession,
  };
}
