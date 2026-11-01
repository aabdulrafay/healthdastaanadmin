'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { Lock, Mail, Eye, EyeOff, ShieldAlert, Clock } from 'lucide-react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [isAccessDenied, setIsAccessDenied] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Client-side rate-limiting and brute-force mitigation
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  const { login } = useAuth();
  const { success, error: toastError } = useToast();
  const router = useRouter();

  // Active countdown timer for security rate-limiting lockout
  useEffect(() => {
    if (cooldownSeconds <= 0) return;

    const interval = setInterval(() => {
      setCooldownSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setFailedAttempts(0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [cooldownSeconds]);

  const handleLogin = async (e?: React.FormEvent | React.MouseEvent) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault();
    }

    if (cooldownSeconds > 0) {
      toastError(
        'Rate-Limit Active',
        `Sign-in temporarily disabled for ${cooldownSeconds}s to protect console.`
      );
      return;
    }

    setErrorMessage('');
    setIsAccessDenied(false);

    if (!email.trim() || !password) {
      setErrorMessage('Please provide both administrator email and password.');
      return;
    }

    setIsSubmitting(true);

    try {
      const user = await login({ email, password, rememberMe });
      setFailedAttempts(0);
      setCooldownSeconds(0);
      success(`Welcome, ${user.name}`, 'You have successfully signed in.');
      router.push('/');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Invalid administrator email or password.';

      if (msg.includes('Access Denied')) {
        setIsAccessDenied(true);
      }

      const nextAttempts = failedAttempts + 1;
      setFailedAttempts(nextAttempts);

      // Trigger client-side lockout on 5 consecutive failures or on explicit 429 / lock signals
      const isRateLimitedOrLocked =
        nextAttempts >= 5 ||
        msg.toLowerCase().includes('too many') ||
        msg.toLowerCase().includes('locked');

      if (isRateLimitedOrLocked) {
        setCooldownSeconds(60);
        const lockMsg =
          'Security lockout activated due to multiple failed login attempts. Sign-in is locked for 60 seconds to protect this administrative account.';
        setErrorMessage(lockMsg);
        toastError('Account Security Lockout', lockMsg);
      } else {
        setErrorMessage(msg);
        toastError('Authentication Failed', msg);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F7F9FF] via-[#F0F4FC] to-[#E9F0FA] dark:from-[#0B131E] dark:via-[#0F1A27] dark:to-[#070D15] flex flex-col justify-between py-10 px-4 sm:px-6 lg:px-8 relative overflow-hidden select-none transition-colors duration-300">
      {/* Top Floating Theme Switcher */}
      <div className="absolute top-6 right-6 z-20">
        <ThemeToggle className="bg-white/70 dark:bg-white/10 backdrop-blur-md shadow-xs" />
      </div>

      {/* Background Subtle Luminous Accents */}
      <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-[#00a896]/10 dark:bg-[#00a896]/15 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -left-32 w-96 h-96 rounded-full bg-[#002654]/10 dark:bg-[#0B3C78]/20 blur-3xl pointer-events-none" />

      {/* Main Administrative Sign-In Card Container */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10 my-auto">
        {/* Brand Header */}
        <div className="text-center space-y-3 mb-8">
          <div className="flex justify-center mb-1">
            <Image
              src="/logo.png"
              alt="HealthDastaan"
              width={240}
              height={153}
              priority
              className="h-16 sm:h-20 w-auto object-contain transition-transform duration-300 hover:scale-102 dark:hidden"
            />
            <Image
              src="/logo-white.png"
              alt="HealthDastaan"
              width={240}
              height={153}
              priority
              className="h-16 sm:h-20 w-auto object-contain transition-transform duration-300 hover:scale-102 hidden dark:block"
            />
          </div>

          <div>
            <h1 className="sr-only">HealthDastaan</h1>
            <div className="inline-flex items-center gap-2 mt-2 px-3.5 py-1 rounded-full bg-white/80 dark:bg-white/10 backdrop-blur-md border border-[#002654]/10 dark:border-white/10 shadow-xs">
              <span className="w-2 h-2 rounded-full bg-[#00875a] dark:bg-[#10B981] shadow-[0_0_6px_#00875A]" />
              <span className="text-xs font-semibold text-[#002654] dark:text-white tracking-wide">
                System Administration Portal
              </span>
            </div>
          </div>

          <p className="text-sm text-[#434750] dark:text-[#CBD5E1] max-w-sm mx-auto leading-relaxed font-medium">
            Authorized healthcare operations and platform governance console.
          </p>
        </div>

        {/* Apple-style Frosted Glass Card Surface */}
        <div className="bg-white/95 dark:bg-[#111C2A] backdrop-blur-xl py-8 px-6 sm:px-10 rounded-3xl border border-white/80 dark:border-[#1E3046] shadow-[0_8px_32px_rgba(0,38,84,0.06),0_1px_3px_rgba(0,0,0,0.04)] dark:shadow-[0_12px_40px_rgba(0,0,0,0.5)] ring-1 ring-black/5 dark:ring-white/5 relative transition-all duration-300">
          {/* Top Tri-Color Clinical Gradient Line */}
          <div className="absolute top-0 left-0 right-0 h-1.5 rounded-t-3xl bg-gradient-to-r from-[#0b3c78] via-[#00a896] to-[#00875a]" />

          {/* Active Security Lockout Alert */}
          {cooldownSeconds > 0 && (
            <div className="mb-6 p-4 rounded-2xl bg-amber-50/90 border border-amber-200/80 text-amber-900 flex items-start gap-3 animate-pulse shadow-xs">
              <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-bold text-amber-800">Security Rate-Limit Active</p>
                <p className="mt-0.5 text-amber-700 leading-relaxed">
                  Too many consecutive failed attempts. Sign-in is locked for{' '}
                  <span className="font-bold font-mono">{cooldownSeconds}s</span> to protect against
                  automated attacks.
                </p>
              </div>
            </div>
          )}

          {/* Access Denied Warning Alert */}
          {isAccessDenied && cooldownSeconds === 0 && (
            <div className="mb-6 p-4 rounded-2xl bg-red-50/90 border border-red-200/80 text-red-900 flex items-start gap-3 shadow-xs">
              <ShieldAlert className="w-5 h-5 text-[#ba1a1a] shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-bold text-[#ba1a1a]">Access Denied</p>
                <p className="mt-0.5 text-red-700 leading-relaxed">{errorMessage}</p>
              </div>
            </div>
          )}

          {/* Generic Error Alert */}
          {errorMessage && !isAccessDenied && cooldownSeconds === 0 && (
            <div className="mb-6 p-3.5 rounded-2xl bg-red-50/90 border border-red-200/80 text-xs text-[#ba1a1a] font-medium flex items-center gap-2 shadow-xs">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form
            className="space-y-5"
            action="javascript:void(0);"
            onSubmit={(e) => {
              e.preventDefault();
              void handleLogin(e);
            }}
          >
            <Input
              label="Administrator Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@healthdastaan.com"
              leftIcon={<Mail className="w-4 h-4" />}
              autoComplete="email"
              disabled={cooldownSeconds > 0}
              required
            />

            <div className="relative">
              <Input
                label="Security Password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                leftIcon={<Lock className="w-4 h-4" />}
                autoComplete="current-password"
                disabled={cooldownSeconds > 0}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-[38px] text-slate-400 hover:text-slate-600 focus:outline-none transition-colors"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                disabled={cooldownSeconds > 0}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 cursor-pointer text-[#434750] dark:text-[#CBD5E1] font-medium">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  disabled={cooldownSeconds > 0}
                  className="rounded-md text-[#002654] focus:ring-[#00a896] w-4 h-4 border-slate-300 dark:border-[#1E3046] dark:bg-[#162436]"
                />
                <span>Remember me</span>
              </label>
              <a
                href="mailto:support@healthdastaan.com"
                className="text-[#006b5f] dark:text-[#0ED2B0] hover:underline font-semibold transition-colors"
              >
                Need help?
              </a>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full font-bold shadow-md shadow-[#002654]/20"
              isLoading={isSubmitting}
              disabled={isSubmitting || cooldownSeconds > 0}
              onClick={(e) => {
                e.preventDefault();
                void handleLogin(e);
              }}
            >
              {cooldownSeconds > 0 ? `Sign-In Locked (${cooldownSeconds}s)` : 'Sign In to Console'}
            </Button>
          </form>
        </div>
      </div>

      {/* Modern Professional Footer */}
      <footer className="relative z-10 w-full py-6 text-center">
        <div className="max-w-md mx-auto space-y-2">
          <div className="flex items-center justify-center gap-4 text-xs font-medium text-[#434750] dark:text-[#8DA8DE]">
            <a
              href="mailto:support@healthdastaan.com"
              className="hover:text-[#002654] dark:hover:text-white transition-colors"
            >
              Support
            </a>
            <span className="text-[#c3c6d1] dark:text-slate-600">•</span>
            <span className="hover:text-[#002654] dark:hover:text-white transition-colors cursor-pointer">
              Privacy
            </span>
            <span className="text-[#c3c6d1] dark:text-slate-600">•</span>
            <span className="hover:text-[#002654] dark:hover:text-white transition-colors cursor-pointer">
              Security
            </span>
          </div>
          <p className="text-xs text-[#737781] dark:text-[#64748B] tracking-wide font-normal">
            © 2026 HealthDastaan. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
