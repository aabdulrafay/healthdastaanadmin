'use client';

import React from 'react';
import { RefreshCw } from 'lucide-react';

interface DataLoaderProps {
  message?: string;
  hint?: string;
  compact?: boolean;
  className?: string;
}

export function DataLoader({
  message = 'Loading data...',
  hint,
  compact = false,
  className = '',
}: DataLoaderProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${
        compact ? 'py-6 px-4 space-y-2' : 'p-12 space-y-3'
      } ${className}`}
    >
      <div className="relative flex items-center justify-center">
        <div className="w-9 h-9 rounded-xl bg-[#00A896]/10 dark:bg-[#00A896]/20 flex items-center justify-center border border-[#00A896]/20 dark:border-[#00A896]/30">
          <RefreshCw className="w-4 h-4 animate-spin text-[#00A896] dark:text-[#0ED2B0]" />
        </div>
      </div>
      <p className="text-sm font-medium text-[#434750] dark:text-[#CBD5E1] tracking-tight">
        {message}
      </p>
      {hint && <p className="text-xs text-[#737781] dark:text-[#8DA8DE] max-w-xs">{hint}</p>}
    </div>
  );
}

interface TableDataLoaderProps {
  colSpan: number;
  message?: string;
  hint?: string;
}

export function TableDataLoader({
  colSpan,
  message = 'Loading records...',
  hint,
}: TableDataLoaderProps) {
  return (
    <tr>
      <td colSpan={colSpan} className="py-8 text-center">
        <DataLoader message={message} hint={hint} compact />
      </td>
    </tr>
  );
}
