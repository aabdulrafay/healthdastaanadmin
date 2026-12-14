import React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps {
  children: React.ReactNode;
  variant?:
    | 'active'
    | 'suspended'
    | 'blocked'
    | 'verified'
    | 'pending'
    | 'rejected'
    | 'unverified'
    | 'role'
    | 'emerald'
    | 'cyan'
    | 'blue'
    | 'amber'
    | 'red'
    | 'neutral';
  size?: 'sm' | 'md';
  dot?: boolean;
  className?: string;
}

export function Badge({
  children,
  variant = 'neutral',
  size = 'md',
  dot = false,
  className,
}: BadgeProps) {
  const tone = badgeTones[variant];

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full leading-none tracking-wide select-none',
        size === 'sm' ? 'px-hd-8' : 'px-hd-12',
        'gap-hd-4 py-hd-4 text-hd-caption',
        statusTones[tone],
        className
      )}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={cn('w-1.5 h-1.5 rounded-full shrink-0', 'bg-current')}
        />
      )}
      <span>{children}</span>
    </span>
  );
}

const statusTones = {
  success: 'bg-hd-success-background text-hd-success',
  warning: 'bg-hd-warning-background text-hd-warning',
  danger: 'bg-hd-danger-background text-hd-danger',
  info: 'bg-hd-info-background text-hd-info',
  neutral: 'bg-hd-surface-muted text-hd-text-secondary',
} as const;

const badgeTones = {
  active: 'success',
  verified: 'success',
  pending: 'warning',
  suspended: 'danger',
  blocked: 'danger',
  rejected: 'danger',
  unverified: 'neutral',
  role: 'info',
  emerald: 'success',
  cyan: 'info',
  blue: 'info',
  amber: 'warning',
  red: 'danger',
  neutral: 'neutral',
} as const;

const catalogue = {
  'Consent status': {
    active: ['success', 'Active'],
    withdrawn: ['danger', 'Withdrawn'],
    expired: ['warning', 'Expired'],
  },
  'Consent access': {
    read: ['info', 'View only'],
    write: ['warning', 'Edit access'],
  },
  'Doctor verification': {
    pending: ['warning', 'Awaiting approval'],
    approved: ['success', 'Approved'],
    rejected: ['danger', 'Rejected'],
  },
  'Clinic/Hospital status': {
    pending: ['warning', 'Awaiting approval'],
    verified: ['success', 'Verified'],
    suspended: ['danger', 'Suspended'],
    rejected: ['danger', 'Rejected'],
  },
  'User status': {
    pending_verification: ['warning', 'Awaiting verification'],
    active: ['success', 'Active'],
    suspended: ['danger', 'Suspended'],
    locked: ['danger', 'Locked'],
    pending: ['warning', 'Pending'],
    blocked: ['danger', 'Blocked'],
  },
  'Record verification': {
    unconfirmed: ['warning', 'Unconfirmed'],
    provisional: ['warning', 'Provisional'],
    differential: ['info', 'Possible diagnosis'],
    confirmed: ['success', 'Confirmed'],
    refuted: ['danger', 'Ruled out'],
    entered_in_error: ['danger', 'Entered in error'],
  },
  'Appointment status': {
    proposed: ['info', 'Proposed'],
    pending: ['warning', 'Pending'],
    booked: ['success', 'Booked'],
    arrived: ['info', 'Arrived'],
    fulfilled: ['success', 'Completed'],
    cancelled: ['danger', 'Cancelled'],
    noshow: ['warning', 'Did not attend'],
    entered_in_error: ['danger', 'Entered in error'],
  },
  'Sync status': {
    pending: ['warning', 'Waiting to sync'],
    processing: ['info', 'Syncing'],
    synced: ['success', 'Synced'],
    failed: ['danger', 'Sync failed'],
  },
  'Payment status': {
    pending: ['warning', 'Pending'],
    paid: ['success', 'Paid'],
    failed: ['danger', 'Failed'],
    cancelled: ['neutral', 'Cancelled'],
    refund_pending: ['warning', 'Refund pending'],
    refunded: ['info', 'Refunded'],
  },
} as const;

type Domain = keyof typeof catalogue;

export function StatusChip({ domain, value }: { domain: Domain; value: string }) {
  const entries: Record<string, readonly [keyof typeof statusTones, string]> = catalogue[domain];
  const [tone, label] = entries[value.replaceAll('-', '_')] ?? ['neutral', 'Unknown status'];
  return (
    <span
      className={cn(
        'inline-flex rounded-hd-pill px-hd-12 py-hd-4 text-hd-caption',
        statusTones[tone]
      )}
    >
      {label}
    </span>
  );
}
