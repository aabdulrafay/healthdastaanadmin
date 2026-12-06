'use client';

import React from 'react';
import { LoadingSkeleton } from './States';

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
      <div className="w-full">
        <LoadingSkeleton />
      </div>
      <p className="text-hd-body-small font-medium text-hd-text-secondary dark:text-hd-text-secondary tracking-tight">
        {message}
      </p>
      {hint && (
        <p className="text-hd-caption text-hd-text-secondary dark:text-hd-info max-w-xs">{hint}</p>
      )}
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
