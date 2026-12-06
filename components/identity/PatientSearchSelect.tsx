'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { maskPhone } from '@/lib/sanitizer';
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
      ? 'border-hd-danger dark:border-hd-danger'
      : variant === 'target'
        ? 'border-hd-success dark:border-hd-success'
        : 'border-hd-border dark:border-hd-border';

  return (
    <div className="space-y-1 relative" ref={containerRef}>
      <label
        htmlFor={inputId}
        className="text-hd-caption font-semibold text-hd-text-secondary dark:text-hd-text-secondary flex items-center justify-between"
      >
        <span>
          {label} {required && <span className="text-hd-danger">*</span>}
        </span>
        {selectedPatient && (
          <span className="text-hd-caption font-normal text-hd-success dark:text-hd-success flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" /> Identity Verified
          </span>
        )}
      </label>

      <div className="relative">
        <input
          id={inputId}
          type="text"
          className={`w-full px-3 py-2 text-hd-caption rounded-xl border bg-hd-surface dark:bg-hd-surface-muted text-hd-text-secondary dark:text-hd-text-secondary placeholder:text-hd-text-secondary focus:outline-none focus:ring-2 focus:ring-hd-secondary/30 transition-all ${borderColor} ${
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
          {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin text-hd-text-secondary" />}
          {searchTerm && !disabled && (
            <button
              type="button"
              onClick={handleClear}
              className="text-hd-text-secondary hover:text-hd-text-secondary dark:hover:text-hd-text-secondary transition-colors p-0.5 rounded"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          {!searchTerm && !isLoading && <Search className="w-3.5 h-3.5 text-hd-text-secondary" />}
        </div>
      </div>

      {/* Autocomplete Dropdown */}
      {isOpen && results.length > 0 && (
        <div className="absolute z-50 left-0 right-0 mt-1 max-h-56 overflow-y-auto rounded-xl bg-hd-surface dark:bg-hd-surface-muted border border-hd-border dark:border-hd-border shadow-xl divide-y divide-hd-border dark:divide-hd-border">
          {results.map((patient) => (
            <button
              key={patient.id}
              type="button"
              onClick={() => handleSelectPatient(patient)}
              className="w-full text-left p-2.5 hover:bg-hd-surface-muted dark:hover:bg-hd-surface-muted/60 transition-colors flex items-center gap-2.5"
            >
              <div className="w-7 h-7 rounded-full bg-hd-success-background dark:bg-hd-success-background/60 text-hd-success dark:text-hd-success flex items-center justify-center font-bold text-hd-caption shrink-0">
                <UserIcon className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-hd-caption font-bold text-hd-text-secondary dark:text-hd-text-secondary truncate">
                  {patient.fullName}
                </p>
                <div className="flex items-center gap-2 text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary">
                  {patient.phone && <span>{maskPhone(patient.phone)}</span>}
                  {patient.email && <span>• {patient.email}</span>}
                  <span className="font-mono text-hd-text-secondary">
                    ID: {patient.id.slice(0, 8)}...
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Verified Patient Demographics Preview Badge */}
      {selectedPatient && (
        <div className="p-2.5 rounded-xl bg-hd-surface-muted dark:bg-hd-surface-muted/40 border border-hd-border/80 dark:border-hd-border/60 text-hd-caption flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-hd-secondary/15 text-hd-secondary flex items-center justify-center font-bold text-hd-caption">
              {selectedPatient.fullName?.charAt(0) || 'P'}
            </div>
            <div>
              <p className="font-bold text-hd-text-secondary dark:text-hd-text-secondary">
                {selectedPatient.fullName}
              </p>
              <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary">
                {maskPhone(selectedPatient.phone || '') ||
                  selectedPatient.email ||
                  'Verified Patient'}
              </p>
            </div>
          </div>
          <span className="text-hd-caption font-mono px-2 py-0.5 rounded bg-hd-surface-muted/60 dark:bg-hd-surface-muted/60 text-hd-text-secondary dark:text-hd-text-secondary">
            {selectedPatient.id.slice(0, 12)}...
          </span>
        </div>
      )}

      {helperText && !selectedPatient && (
        <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary">
          {helperText}
        </p>
      )}
    </div>
  );
}
