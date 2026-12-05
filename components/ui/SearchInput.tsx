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
      <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 group-focus-within:text-[#00A896] dark:group-focus-within:text-[#0ED2B0] pointer-events-none transition-colors duration-200" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full h-10 pl-10 pr-9 text-sm text-[#121D27] dark:text-[#F1F5F9] bg-slate-50/70 dark:bg-[#111C2A] hover:bg-slate-50 dark:hover:bg-[#162436] focus:bg-white dark:focus:bg-[#111C2A] rounded-xl border border-slate-200 dark:border-[#1E3046] placeholder:text-slate-400 dark:placeholder:text-slate-500 shadow-xs focus:outline-none focus:border-[#00A896] dark:focus:border-[#00B4D8] focus:ring-4 focus:ring-[#00A896]/15 dark:focus:ring-[#00B4D8]/20 transition-all duration-200 ease-out"
      />
      {value && (
        <button
          onClick={() => onChange('')}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-md transition-colors"
          aria-label="Clear search"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
