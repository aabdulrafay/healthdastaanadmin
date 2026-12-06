import React from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search by name, email, or identifier...',
  className,
}: SearchInputProps) {
  return (
    <div className={cn('relative w-full max-w-md group', className)}>
      <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-hd-text-secondary dark:text-hd-text-secondary group-focus-within:text-hd-secondary dark:group-focus-within:text-hd-secondary pointer-events-none transition-colors duration-200" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full h-10 pl-10 pr-9 text-hd-body-small text-hd-text-primary dark:text-hd-text-primary bg-hd-surface-muted/70 dark:bg-hd-surface hover:bg-hd-surface-muted dark:hover:bg-hd-surface-muted focus:bg-hd-surface dark:focus:bg-hd-surface rounded-xl border border-hd-border dark:border-hd-border placeholder:text-hd-text-secondary dark:placeholder:text-hd-text-secondary shadow-xs focus:outline-none focus:border-hd-secondary dark:focus:border-hd-secondary focus:ring-4 focus:ring-hd-secondary/15 dark:focus:ring-hd-secondary/20 transition-all duration-200 ease-out"
      />
      {value && (
        <button
          onClick={() => onChange('')}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-hd-text-secondary dark:text-hd-text-secondary hover:text-hd-text-secondary dark:hover:text-hd-primary-foreground p-1 rounded-md transition-colors"
          aria-label="Clear search"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
