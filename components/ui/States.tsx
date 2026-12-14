import type { ReactNode } from 'react';
import { Button } from './Button';

export function PageHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <h1 className="font-bold text-hd-h2 text-hd-text-primary dark:text-hd-text-primary">
        {title}
      </h1>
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
      <p>{children}</p>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-hd-field border border-hd-border p-4 text-hd-text-secondary">
      {children}
    </p>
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
