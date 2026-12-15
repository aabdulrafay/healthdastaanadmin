'use client';

import React from 'react';
import Image from 'next/image';

interface PageLoaderProps {
  title?: string;
  subtitle?: string;
  statusText?: string;
}

export function PageLoader({
  title = 'Setting Up Your Workspace',
  subtitle = 'Please hold on a moment while we load your dashboard and preferences.',
  statusText = 'Secure & Private Connection',
}: PageLoaderProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-hd-background via-hd-info to-hd-secondary dark:from-hd-background dark:via-hd-info dark:to-hd-secondary flex flex-col items-center justify-center p-6 relative overflow-hidden select-none transition-colors duration-300">
      {/* Soft, calming ambient illumination fields */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[550px] bg-gradient-to-br from-hd-secondary/10 to-hd-primary/5 dark:from-hd-secondary/15 dark:to-hd-info/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-hd-secondary/5 dark:bg-hd-secondary/10 rounded-full blur-2xl pointer-events-none" />

      {/* Executive Glassmorphic Card */}
      <div className="relative z-10 max-w-sm w-full bg-hd-surface/80 dark:bg-hd-surface/85 backdrop-blur-3xl border border-hd-border/80 dark:border-hd-border shadow-hd-floating dark:shadow-hd-floating ring-1 ring-hd-border/[0.03] dark:ring-hd-focus-ring/[0.05] rounded-hd-xlarge p-9 flex flex-col items-center text-center space-y-7 animate-in fade-in zoom-in-95 duration-300">
        {/* HealthDastaan Brand Emblem with Organic Breathing Glow */}
        <div className="relative flex items-center justify-center">
          <div className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-hd-secondary/20 via-hd-info/15 to-hd-secondary/10 blur-xl animate-gentle-breathe" />
          <div className="relative w-20 h-20 rounded-2xl bg-hd-surface dark:bg-hd-surface-muted border border-hd-border/60 dark:border-hd-border shadow-hd-floating dark:shadow-hd-floating flex items-center justify-center p-3.5 transition-transform duration-300">
            <Image
              src="/logo.png"
              alt="HealthDastaan"
              width={80}
              height={80}
              className="w-full h-full object-contain dark:hidden"
              priority
            />
            <Image
              src="/logo-white.png"
              alt="HealthDastaan"
              width={80}
              height={80}
              className="w-full h-full object-contain hidden dark:block"
              priority
            />
          </div>
        </div>

        {/* Calm, Human-Centered Messaging (Strictly Zero Technical Jargon) */}
        <div className="space-y-2 flex flex-col items-center">
          <h2 className="text-hd-h3 font-bold text-hd-primary dark:text-hd-text-primary tracking-tight">
            {title}
          </h2>
          <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary font-medium leading-relaxed max-w-[250px]">
            {subtitle}
          </p>
        </div>

        {/* Apple-Style Sleek Progress Track */}
        <div className="w-48 h-1 bg-hd-surface-muted/60 dark:bg-hd-text-primary/10 rounded-full overflow-hidden relative shadow-inner">
          <div className="absolute inset-y-0 w-24 bg-gradient-to-r from-transparent via-hd-secondary dark:via-hd-secondary to-transparent rounded-full animate-shimmer-slide" />
        </div>

        {/* Reassuring Security Badge (Human-Friendly, Professional) */}
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-hd-surface-muted/80 dark:bg-hd-text-primary/[0.04] border border-hd-border/60 dark:border-hd-border/10 text-hd-caption font-semibold text-hd-text-secondary dark:text-hd-text-secondary shadow-xs">
          <span className="w-1.5 h-1.5 rounded-full bg-hd-success dark:bg-hd-success animate-pulse" />
          <span>{statusText}</span>
        </div>
      </div>
    </div>
  );
}
