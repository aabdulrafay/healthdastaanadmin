'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import QRCode from 'qrcode';
import Link from 'next/link';
import Image from 'next/image';
import { AuthenticatorCodeField } from '@/components/ui/AuthenticatorCodeField';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { PageHeader, ErrorState } from '@/components/ui/States';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { authService } from '@/services/authService';
import { ApiError, apiClient, resetAdminSessionLock } from '@/services/apiClient';
import {
  errorMessage,
  getErrorReferenceLabel,
  getUserFacingErrorMessage,
} from '@/lib/errorMessage';

type Phase = 'password' | 'setup' | 'verify' | 'challenge' | 'codes';

export default function LoginPage() {
  const [phase, setPhase] = useState<Phase>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [factor, setFactor] = useState('');
  const [recovery, setRecovery] = useState(false);
  const [qr, setQr] = useState('');
  const [key, setKey] = useState('');
  const [codes, setCodes] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [errorRef, setErrorRef] = useState<string | null>(null);
  const [sessionNotice, setSessionNotice] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [delay, setDelay] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('reason') === 'idle') {
      setSessionNotice('You were signed out after 15 minutes without activity');
    } else if (params.get('expired') === '1') {
      setSessionNotice('Your session has ended. Sign in again to continue.');
    }
  }, []);

  useEffect(() => {
    if (!delay) return;
    const timer = setTimeout(() => setDelay((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [delay]);

  const post = <T,>(path: string, payload: object) =>
    apiClient<T>(path, {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuth: true,
    });

  function openConsole() {
    // Reload the auth provider after the server has issued fresh HttpOnly cookies.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign('/');
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || delay) return;
    setFieldErrors({});
    if (phase === 'password') {
      const nextErrors: { email?: string; password?: string } = {};
      if (!email.trim()) nextErrors.email = errorMessage('VALIDATION_FAILED');
      if (password.length < 8) nextErrors.password = errorMessage('VALIDATION_FAILED');
      if (Object.keys(nextErrors).length > 0) {
        setFieldErrors(nextErrors);
        return;
      }
    }
    setBusy(true);
    setError('');
    setErrorRef(null);
    setSessionNotice('');
    setSuccessMessage('');
    try {
      if (phase === 'password') {
        const result = await authService.beginLogin({ email, password });
        setPassword('');
        setPhase(result.enrolled ? 'challenge' : 'setup');
      } else if (phase === 'setup') {
        const result = await post<{ otpauthUri: string }>('/auth/mfa/setup', {});
        const secret = new URL(result.otpauthUri).searchParams.get('secret');
        if (!secret) throw new Error('The setup key is unavailable. Start setup again.');
        const image = await QRCode.toDataURL(result.otpauthUri);
        setQr(image);
        setKey(secret);
        setPhase('verify');
      } else if (phase === 'verify' || phase === 'challenge') {
        const result = await post<{ recoveryCodes?: string[] }>(
          phase === 'verify' ? '/auth/mfa/setup/verify' : '/auth/mfa/challenge',
          recovery ? { recoveryCode: factor.trim() } : { code: factor.trim() }
        );
        resetAdminSessionLock();
        setFactor('');
        setQr('');
        setKey('');
        if (result.recoveryCodes) {
          setCodes(result.recoveryCodes);
          setSuccessMessage('Signed in successfully. Save your recovery codes to continue.');
          setPhase('codes');
        } else {
          setSuccessMessage('Signed in successfully. Opening admin console...');
          setTimeout(() => openConsole(), 600);
        }
      }
    } catch (cause) {
      if (cause instanceof ApiError) {
        setError(
          cause.errorCode
            ? getUserFacingErrorMessage(cause)
            : cause.message || getUserFacingErrorMessage(cause)
        );
        setErrorRef(getErrorReferenceLabel(cause));
      } else {
        setError(getUserFacingErrorMessage(cause, 'Sign-in could not be completed.'));
        setErrorRef(null);
      }
      if (cause instanceof ApiError && cause.status === 429) {
        const details = cause.data as { retryAfterSeconds?: number } | undefined;
        if (typeof details?.retryAfterSeconds === 'number')
          setDelay(Math.ceil(details.retryAfterSeconds));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-md space-y-5 p-6">
      <div className="flex items-center justify-between gap-hd-16">
        <Image
          src="/logo.png"
          alt="HealthDastaan"
          width={76}
          height={48}
          priority
          className="h-12 w-auto object-contain dark:hidden"
        />
        <Image
          src="/logo-white.png"
          alt="HealthDastaan"
          width={76}
          height={48}
          priority
          className="hidden h-12 w-auto object-contain dark:block"
        />
        <div className="flex-1">
          <PageHeader title="HealthDastaan Administration" action={<ThemeToggle />} />
        </div>
      </div>
      {sessionNotice && !error && (
        <div
          role="status"
          className="rounded-hd-field border border-hd-border bg-hd-surface-muted p-hd-12 text-hd-body-small text-hd-text-primary font-medium"
        >
          {sessionNotice}
        </div>
      )}
      {successMessage && !error && (
        <div
          role="status"
          className="rounded-hd-field border border-hd-success bg-hd-surface-muted p-hd-12 text-hd-body-small text-hd-success font-medium"
        >
          {successMessage}
        </div>
      )}
      {error && (
        <ErrorState>
          <>
            <span className="block">{error}</span>
            {errorRef && <span className="block text-hd-caption opacity-90">{errorRef}</span>}
          </>
        </ErrorState>
      )}
      {delay > 0 && <p role="status">Try again in {delay} seconds.</p>}
      {phase === 'codes' ? (
        <section className="space-y-4" aria-labelledby="recovery-title">
          <h2 id="recovery-title" className="font-bold">
            Save your recovery codes
          </h2>
          <p>Each code can be used once. Save them somewhere secure before continuing.</p>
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
          <Button
            disabled={!saved}
            onClick={() => {
              setCodes([]);
              openConsole();
            }}
          >
            Continue to console
          </Button>
        </section>
      ) : (
        <form className="space-y-4" onSubmit={submit} noValidate>
          {phase === 'password' && (
            <>
              <Input
                label="Administrator Email"
                type="email"
                autoComplete="username"
                value={email}
                error={fieldErrors.email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
                }}
                required
              />
              <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1">
                  <Input
                    label="Security Password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    error={fieldErrors.password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      if (fieldErrors.password)
                        setFieldErrors((prev) => ({ ...prev, password: undefined }));
                    }}
                    required
                    minLength={8}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="min-h-hd-target min-w-hd-target flex shrink-0 items-center justify-center rounded-md border border-hd-border text-hd-text-secondary hover:text-hd-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hd-focus-ring"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </>
          )}
          {phase === 'setup' && <p>Set up your authenticator to continue.</p>}
          {phase === 'verify' && (
            <>
              <h2 className="font-bold">Scan the QR code</h2>
              {/* The in-memory data URL is generated locally and must not be sent to an optimizer. */}
              <img src={qr} alt="Authenticator enrolment QR code" width={192} height={192} />
              <p>
                Manual setup key <code className="break-all">{key}</code>
              </p>
            </>
          )}
          {(phase === 'verify' || phase === 'challenge') && (
            <AuthenticatorCodeField
              recovery={recovery}
              value={factor}
              onChange={(event) => setFactor(event.target.value)}
            />
          )}
          <div className="flex flex-wrap gap-hd-8">
            <Button type="submit" isLoading={busy} disabled={busy || delay > 0}>
              {phase === 'password'
                ? 'Sign In'
                : phase === 'setup'
                  ? 'Set up authenticator'
                  : 'Verify code'}
            </Button>
            {phase === 'challenge' && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setRecovery(!recovery);
                  setFactor('');
                }}
              >
                {recovery ? 'Use authenticator code' : 'Use a recovery code'}
              </Button>
            )}
            {phase !== 'password' && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setPhase('password');
                  setFactor('');
                  setQr('');
                  setKey('');
                  setRecovery(false);
                }}
              >
                Start over
              </Button>
            )}
          </div>
        </form>
      )}
      {phase === 'password' && (
        <Link
          href="mailto:support@healthdastaan.com"
          className="inline-flex min-h-hd-target items-center py-2 text-sm text-hd-primary underline-offset-4 hover:underline"
        >
          Need help?
        </Link>
      )}
    </main>
  );
}
