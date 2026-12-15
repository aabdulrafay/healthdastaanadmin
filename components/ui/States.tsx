import type { ReactNode } from 'react';
import { Button } from './Button';

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-0 flex-1">
        <h1 className="font-bold text-hd-h2 text-hd-text-primary dark:text-hd-text-primary">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 text-hd-body-small text-hd-text-secondary dark:text-hd-text-secondary">
            {subtitle}
          </p>
        )}
      </div>
      {action}
    </header>
  );
}

export function ErrorState({ children, onRetry }: { children: ReactNode; onRetry?: () => void }) {
  return (
    <div
      className="space-y-3 rounded-hd-field bg-hd-danger-background p-4 text-hd-danger"
      role="alert"
    >
      <div>{children}</div>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function EmptyState({
  children,
  icon,
  title,
  action,
}: {
  children: ReactNode;
  icon?: ReactNode;
  title?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-start gap-2 rounded-hd-xlarge border border-hd-border bg-hd-surface-muted/40 p-5 text-hd-text-secondary">
      {icon && (
        <span aria-hidden="true" className="text-hd-secondary">
          {icon}
        </span>
      )}
      {title && <p className="text-hd-body-small font-semibold text-hd-text-primary">{title}</p>}
      <div className="text-hd-body-small">{children}</div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}

export function LoadingSkeleton() {
  return (
    <div
      className="min-h-hd-target animate-pulse rounded-hd-field bg-hd-surface-muted motion-reduce:animate-none"
      role="status"
      aria-label="Loading"
    />
  );
}
