'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { AuthenticatorCodeField } from '@/components/ui/AuthenticatorCodeField';
import { Button } from '@/components/ui/Button';
import { ErrorState, PageHeader } from '@/components/ui/States';
import { ApiError, apiClient } from '@/services/apiClient';

export default function SecurityPage() {
  const [factor, setFactor] = useState('');
  const [codes, setCodes] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [delay, setDelay] = useState(0);
  useEffect(() => {
    if (!delay) return;
    const timer = setTimeout(() => setDelay((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [delay]);

  async function regenerate(event: FormEvent) {
    event.preventDefault();
    if (busy || delay) return;
    setBusy(true);
    setError('');
    try {
      const response = await apiClient<{ recoveryCodes: string[] }>(
        '/auth/mfa/recovery-codes/regenerate',
        {
          method: 'POST',
          body: JSON.stringify({ code: factor }),
          skipAuth: true,
        }
      );
      if (!Array.isArray(response.recoveryCodes) || response.recoveryCodes.length !== 10)
        throw new Error('The service did not return ten recovery codes.');
      setCodes(response.recoveryCodes);
      setSaved(false);
      setFactor('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Recovery codes could not be generated.');
      if (cause instanceof ApiError && cause.status === 429) {
        const data = cause.data as { retryAfterSeconds?: number };
        if (data?.retryAfterSeconds) setDelay(Math.ceil(data.retryAfterSeconds));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminLayout>
      <section className="max-w-xl space-y-4">
        <PageHeader title="Security" />
        {error && <ErrorState>{error}</ErrorState>}
        {delay > 0 && <p role="status">Try again in {delay} seconds.</p>}
        {codes.length > 0 ? (
          <>
            <p>Save your new single-use recovery codes.</p>
            <ul className="grid grid-cols-2 gap-2 font-mono">
              {codes.map((code) => (
                <li key={code}>{code}</li>
              ))}
            </ul>
            <label className="block">
              <input
                type="checkbox"
                checked={saved}
                onChange={(event) => setSaved(event.target.checked)}
              />{' '}
              I have saved them
            </label>
            <Button disabled={!saved} onClick={() => setCodes([])}>
              Done
            </Button>
          </>
        ) : (
          <form onSubmit={regenerate} className="space-y-4">
            <p>
              Generating new codes invalidates your previous ones. Enter a fresh authenticator code.
            </p>
            <AuthenticatorCodeField
              value={factor}
              onChange={(event) => setFactor(event.target.value)}
            />
            <Button type="submit" isLoading={busy} disabled={busy || delay > 0}>
              Regenerate recovery codes
            </Button>
          </form>
        )}
      </section>
    </AdminLayout>
  );
}
