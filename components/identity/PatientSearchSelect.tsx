'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { User } from '@/types/user';
import { userService } from '@/services/userService';
import { Search, CheckCircle2, X, User as UserIcon, Loader2 } from 'lucide-react';

interface PatientSearchSelectProps {
  label: string;
  placeholder?: string;
  value: string;
  onChange: (id: string, patient?: User | null) => void;
  required?: boolean;
  disabled?: boolean;
  helperText?: string;
  variant?: 'source' | 'target' | 'default';
}

export function PatientSearchSelect({
  label,
  placeholder = 'Search by Name, Phone, CNIC, or Record ID',
  value,
  onChange,
  required = false,
  disabled = false,
  helperText,
  variant = 'default',
}: PatientSearchSelectProps) {
  const [searchTerm, setSearchTerm] = useState(value);
  const [results, setResults] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<User | null>(null);
  const inputId = React.useId();

  const containerRef = useRef<HTMLDivElement>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Sync external value changes
  useEffect(() => {
    setSearchTerm(value);
    if (!value) {
      setSelectedPatient(null);
    }
  }, [value]);

  // Click outside to close dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchPatients = useCallback(async (query: string) => {
    if (!query || query.trim().length < 2) {
      setResults([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const res = await userService.getUsers({
        search: query.trim(),
        role: 'patient',
      });
      setResults(res.users || []);
    } catch {
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchTerm(val);
    onChange(val, null);
    setSelectedPatient(null);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    if (val.trim().length >= 2) {
      setIsOpen(true);
      debounceTimerRef.current = setTimeout(() => {
        searchPatients(val);
      }, 300);
    } else {
      setResults([]);
      setIsOpen(false);
    }
  };

  const handleSelectPatient = (patient: User) => {
    const resolvedId = patient.patientId || patient.id;
    setSelectedPatient(patient);
    setSearchTerm(patient.fullName || resolvedId);
    onChange(resolvedId, patient);
    setIsOpen(false);
    setResults([]);
  };

  const handleClear = () => {
    setSearchTerm('');
    setSelectedPatient(null);
    onChange('', null);
    setResults([]);
    setIsOpen(false);
  };

  const borderColor =
    variant === 'source'
      ? 'border-red-300 dark:border-red-800'
      : variant === 'target'
        ? 'border-emerald-300 dark:border-emerald-800'
        : 'border-slate-300 dark:border-slate-700';

  return (
    <div className="space-y-1 relative" ref={containerRef}>
      <label
        htmlFor={inputId}
        className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between"
      >
        <span>
          {label} {required && <span className="text-red-500">*</span>}
        </span>
        {selectedPatient && (
          <span className="text-[11px] font-normal text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" /> Identity Verified
          </span>
        )}
      </label>

      <div className="relative">
        <input
          id={inputId}
          type="text"
          className={`w-full px-3 py-2 text-xs rounded-xl border bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00A896]/30 transition-all ${borderColor} ${
            disabled ? 'opacity-50 cursor-not-allowed' : ''
          }`}
          placeholder={placeholder}
          value={searchTerm}
          onChange={handleInputChange}
          onFocus={() => {
            if (results.length > 0) setIsOpen(true);
          }}
          disabled={disabled}
        />

        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-400" />}
          {searchTerm && !disabled && (
            <button
              type="button"
              onClick={handleClear}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors p-0.5 rounded"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          {!searchTerm && !isLoading && <Search className="w-3.5 h-3.5 text-slate-400" />}
        </div>
      </div>

      {/* Autocomplete Dropdown */}
      {isOpen && results.length > 0 && (
        <div className="absolute z-50 left-0 right-0 mt-1 max-h-56 overflow-y-auto rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl divide-y divide-slate-100 dark:divide-slate-800">
          {results.map((patient) => (
            <button
              key={patient.id}
              type="button"
              onClick={() => handleSelectPatient(patient)}
              className="w-full text-left p-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors flex items-center gap-2.5"
            >
              <div className="w-7 h-7 rounded-full bg-teal-100 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 flex items-center justify-center font-bold text-xs shrink-0">
                <UserIcon className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                  {patient.fullName}
                </p>
                <div className="flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                  {patient.phone && <span>{patient.phone}</span>}
                  {patient.email && <span>• {patient.email}</span>}
                  <span className="font-mono text-slate-400">ID: {patient.id.slice(0, 8)}...</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Verified Patient Demographics Preview Badge */}
      {selectedPatient && (
        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/60 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-[#00A896]/15 text-[#00A896] flex items-center justify-center font-bold text-[10px]">
              {selectedPatient.fullName?.charAt(0) || 'P'}
            </div>
            <div>
              <p className="font-bold text-slate-800 dark:text-slate-200">
                {selectedPatient.fullName}
              </p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                {selectedPatient.phone || selectedPatient.email || 'Verified Patient'}
              </p>
            </div>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-200/60 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300">
            {selectedPatient.id.slice(0, 12)}...
          </span>
        </div>
      )}

      {helperText && !selectedPatient && (
        <p className="text-[11px] text-slate-500 dark:text-slate-400">{helperText}</p>
      )}
    </div>
  );
}
