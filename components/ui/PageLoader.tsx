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
    <div className="min-h-screen bg-gradient-to-br from-[#F7F9FF] via-[#F1F5FD] to-[#E9F0FA] dark:from-[#0B131E] dark:via-[#0F1A27] dark:to-[#070D15] flex flex-col items-center justify-center p-6 relative overflow-hidden select-none transition-colors duration-300">
      {/* Soft, calming ambient illumination fields */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[550px] bg-gradient-to-br from-[#00A896]/10 to-[#002654]/5 dark:from-[#00A896]/15 dark:to-[#0B3C78]/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-[#00A896]/5 dark:bg-[#00B4D8]/10 rounded-full blur-2xl pointer-events-none" />

      {/* Executive Glassmorphic Card */}
      <div className="relative z-10 max-w-sm w-full bg-white/80 dark:bg-[#111C2A]/85 backdrop-blur-3xl border border-white/80 dark:border-[#1E3046] shadow-[0_24px_64px_-12px_rgba(0,38,84,0.08)] dark:shadow-[0_24px_64px_-12px_rgba(0,0,0,0.5)] ring-1 ring-black/[0.03] dark:ring-white/[0.05] rounded-[28px] p-9 flex flex-col items-center text-center space-y-7 animate-in fade-in zoom-in-95 duration-300">
        {/* HealthDastaan Brand Emblem with Organic Breathing Glow */}
        <div className="relative flex items-center justify-center">
          <div className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-[#00A896]/20 via-[#0B3C78]/15 to-[#00A896]/10 blur-xl animate-gentle-breathe" />
          <div className="relative w-20 h-20 rounded-2xl bg-white dark:bg-[#162436] border border-slate-200/60 dark:border-[#1E3046] shadow-[0_4px_20px_rgba(0,38,84,0.06)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.3)] flex items-center justify-center p-3.5 transition-transform duration-300">
            <Image
              src="/logo.png"
              alt="HealthDastaan"
              width={80}
              height={80}
              className="w-full h-full object-contain"
              priority
            />
          </div>
        </div>

        {/* Calm, Human-Centered Messaging (Strictly Zero Technical Jargon) */}
        <div className="space-y-2 flex flex-col items-center">
          <h2 className="text-lg font-bold text-[#002654] dark:text-[#F1F5F9] tracking-tight">
            {title}
          </h2>
          <p className="text-xs text-[#737781] dark:text-[#CBD5E1] font-medium leading-relaxed max-w-[250px]">
            {subtitle}
          </p>
        </div>

        {/* Apple-Style Sleek Progress Track */}
        <div className="w-48 h-1 bg-slate-200/60 dark:bg-white/10 rounded-full overflow-hidden relative shadow-inner">
          <div className="absolute inset-y-0 w-24 bg-gradient-to-r from-transparent via-[#00A896] dark:via-[#0ED2B0] to-transparent rounded-full animate-shimmer-slide" />
        </div>

        {/* Reassuring Security Badge (Human-Friendly, Professional) */}
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-50/80 dark:bg-white/[0.04] border border-slate-200/60 dark:border-white/10 text-[11px] font-semibold text-[#434750] dark:text-[#CBD5E1] shadow-xs">
          <span className="w-1.5 h-1.5 rounded-full bg-[#00875A] dark:bg-[#10B981] animate-pulse" />
          <span>{statusText}</span>
        </div>
      </div>
    </div>
  );
}
