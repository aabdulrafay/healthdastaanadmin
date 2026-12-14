import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import {
  ADMIN_BROADCAST_CHANNEL,
  useIdleTimeout,
  resolveEffectiveRemainingSeconds,
} from '../useIdleTimeout';

describe('useIdleTimeout & session helpers', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('resolves idleRemainingSeconds before maxAge remainingSeconds', () => {
    expect(
      resolveEffectiveRemainingSeconds({
        remainingSeconds: 1200,
        idleRemainingSeconds: 45,
        maxAgeRemainingSeconds: 7200,
      })
    ).toBe(45);
  });

  it('opens 14-minute warning at <= 60s remaining and allows Stay signed in', async () => {
    const fetchSessionStatus = vi.fn().mockResolvedValue({
      remainingSeconds: 45,
      idleRemainingSeconds: 45,
      maxAgeRemainingSeconds: 7000,
    });
    const pingActivity = vi.fn().mockResolvedValue({ id: 'adm-1' });
    const onSignOut = vi.fn();

    const { result } = renderHook(() =>
      useIdleTimeout({
        enabled: true,
        pollIntervalMs: 30_000,
        warningThresholdSeconds: 60,
        fetchSessionStatus,
        pingActivity,
        onSignOut,
      })
    );

    await act(async () => {
      await result.current.checkSession();
    });

    expect(result.current.warningSeconds).toBe(45);

    await act(async () => {
      await result.current.staySignedIn();
    });

    expect(pingActivity).toHaveBeenCalledTimes(1);
    expect(result.current.warningSeconds).toBeNull();
    expect(onSignOut).not.toHaveBeenCalled();
  });

  it('triggers idle sign-out when countdown expires or SESSION_IDLE_TIMEOUT occurs', async () => {
    const fetchSessionStatus = vi.fn().mockRejectedValue({ errorCode: 'SESSION_IDLE_TIMEOUT' });
    const pingActivity = vi.fn();
    const onSignOut = vi.fn();

    const { result } = renderHook(() =>
      useIdleTimeout({
        enabled: true,
        pollIntervalMs: 30_000,
        warningThresholdSeconds: 60,
        fetchSessionStatus,
        pingActivity,
        onSignOut,
      })
    );

    await act(async () => {
      await result.current.checkSession();
    });

    expect(onSignOut).toHaveBeenCalledWith('idle', true);
  });

  it('signs out across tabs when BroadcastChannel idle_logout arrives', async () => {
    const listeners: Array<(event: MessageEvent<{ type?: string }>) => void> = [];
    const OriginalBC = globalThis.BroadcastChannel;

    class MockBroadcastChannel {
      name: string;
      set onmessage(cb: (event: MessageEvent<{ type?: string }>) => void) {
        listeners.push(cb);
      }
      constructor(name: string) {
        this.name = name;
      }
      postMessage() {}
      close() {}
    }
    vi.stubGlobal('BroadcastChannel', MockBroadcastChannel);

    const onSignOut = vi.fn();
    renderHook(() =>
      useIdleTimeout({
        enabled: true,
        fetchSessionStatus: vi.fn(),
        pingActivity: vi.fn(),
        onSignOut,
      })
    );

    expect(listeners.length).toBeGreaterThan(0);
    act(() => {
      listeners[0]({ data: { type: 'idle_logout' } } as MessageEvent<{ type?: string }>);
    });

    expect(onSignOut).toHaveBeenCalledWith('idle', false);
    expect(ADMIN_BROADCAST_CHANNEL).toBe('hd_admin_session_sync');
    vi.stubGlobal('BroadcastChannel', OriginalBC);
  });
});
