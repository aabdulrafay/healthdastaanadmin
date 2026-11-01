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
      <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#00A896] pointer-events-none transition-colors duration-200" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full h-10 pl-10 pr-9 text-sm text-[#121D27] bg-slate-50/70 hover:bg-slate-50 focus:bg-white rounded-xl border border-slate-200 placeholder:text-slate-400 shadow-xs focus:outline-none focus:border-[#00A896] focus:ring-4 focus:ring-[#00A896]/15 transition-all duration-200 ease-out"
      />
      {value && (
        <button
          onClick={() => onChange('')}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 rounded-md transition-colors"
          aria-label="Clear search"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
