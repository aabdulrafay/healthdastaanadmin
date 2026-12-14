'use client';

import React, { useId, useState } from 'react';
import { Modal } from './Modal';
import { Button } from './Button';
import { AlertTriangle, AlertCircle, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void> | void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  type?: 'danger' | 'warning' | 'info';
  requireReason?: boolean;
  reasonMinLength?: number;
  reasonMaxLength?: number;
  children?: React.ReactNode;
  reasonPlaceholder?: string;
  isLoading?: boolean;
}

export function ConfirmDialog(props: ConfirmDialogProps) {
  return props.isOpen ? <OpenConfirmDialog {...props} /> : null;
}

function OpenConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm Action',
  cancelLabel = 'Cancel',
  type = 'danger',
  requireReason = false,
  reasonMinLength = 5,
  reasonMaxLength = 500,
  children,
  reasonPlaceholder = 'Please specify the clinical or operational reason...',
  isLoading = false,
}: ConfirmDialogProps) {
  const reasonId = useId();
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const handleConfirm = async () => {
    if (requireReason) {
      const trimmed = reason.trim();
      if (!trimmed) {
        setError('A reason is required to perform this administrative action.');
        return;
      }
      if (trimmed.length < reasonMinLength) {
        setError('Enter at least ' + reasonMinLength + ' characters.');
        return;
      }
      if (trimmed.length > reasonMaxLength) {
        setError('Reason must not exceed ' + reasonMaxLength + ' characters.');
        return;
      }
    }
    setError('');
    await onConfirm(reason.trim());
  };

  const handleClose = () => {
    if (isLoading) return;
    setReason('');
    setError('');
    onClose();
  };

  const iconConfig = {
    danger: {
      icon: <AlertTriangle className="w-5 h-5 text-hd-danger dark:text-hd-danger" />,
      bg: 'bg-hd-danger-background/80 dark:bg-hd-danger-background/30',
      border: 'border-hd-danger/80 dark:border-hd-danger/40',
    },
    warning: {
      icon: <AlertCircle className="w-5 h-5 text-hd-warning dark:text-hd-warning" />,
      bg: 'bg-hd-warning-background/80 dark:bg-hd-warning-background/30',
      border: 'border-hd-warning/80 dark:border-hd-warning/40',
    },
    info: {
      icon: <Info className="w-5 h-5 text-hd-secondary dark:text-hd-secondary" />,
      bg: 'bg-hd-info-background/80 dark:bg-hd-info-background/30',
      border: 'border-hd-info/80 dark:border-hd-info/40',
    },
  }[type];

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={title}
      maxWidth="md"
      footer={
        <>
          <Button
            variant="outline"
            size="sm"
            onClick={handleClose}
            disabled={isLoading}
            data-initial-focus={type === 'danger' || type === 'warning' ? 'true' : undefined}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={type === 'danger' ? 'danger' : 'primary'}
            size="sm"
            onClick={handleConfirm}
            isLoading={isLoading}
            data-initial-focus={type === 'info' ? 'true' : undefined}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div
          className={cn(
            'p-4 rounded-xl border flex items-start gap-3.5 shadow-xs',
            iconConfig.bg,
            iconConfig.border
          )}
        >
          <div className="shrink-0 mt-0.5">{iconConfig.icon}</div>
          <p className="text-hd-body-small text-hd-text-primary dark:text-hd-text-primary leading-relaxed font-medium">
            {description}
          </p>
        </div>

        {children}
        {requireReason && (
          <div className="space-y-1.5">
            <label
              htmlFor={reasonId}
              className="block text-hd-caption font-semibold uppercase tracking-wider text-hd-text-secondary dark:text-hd-text-secondary pl-0.5"
            >
              Reason / Justification <span className="text-hd-danger dark:text-hd-danger">*</span>
            </label>
            <textarea
              id={reasonId}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? reasonId + '-error' : undefined}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (error) setError('');
              }}
              rows={3}
              placeholder={reasonPlaceholder}
              className="w-full p-3 text-hd-body-small rounded-xl border border-hd-border dark:border-hd-border bg-hd-surface-muted/60 dark:bg-hd-surface text-hd-text-primary dark:text-hd-text-primary focus:bg-hd-surface dark:focus:bg-hd-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hd-focus-ring focus:border-hd-secondary dark:focus:border-hd-secondary transition-all duration-200 ease-out"
            />
            {error && (
              <p
                id={reasonId + '-error'}
                role="alert"
                className="text-hd-caption text-hd-danger dark:text-hd-danger font-medium pl-0.5"
              >
                {error}
              </p>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
