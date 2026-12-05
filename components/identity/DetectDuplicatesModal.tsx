'use client';

import React, { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { identityService } from '@/services/identityService';
import { DuplicateDetectionResult } from '@/types/identity';
import { useToast } from '@/hooks/useToast';
import { ScanFace, CheckCircle2, Sparkles } from 'lucide-react';

interface DetectDuplicatesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function DetectDuplicatesModal({ isOpen, onClose, onSuccess }: DetectDuplicatesModalProps) {
  const { success, error: toastError } = useToast();

  const [mode, setMode] = useState<'global' | 'single'>('global');
  const [patientId, setPatientId] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<DuplicateDetectionResult | null>(null);

  const handleRunDetection = async () => {
    setIsRunning(true);
    setResult(null);
    try {
      const payload =
        mode === 'single' && patientId.trim() ? { patientId: patientId.trim() } : undefined;
      const res = await identityService.detectDuplicates(payload);
      setResult(res);
      success('Duplicate Detection Complete', res.message);
      onSuccess();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to run duplicate detection';
      toastError('Detection Failed', msg);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Run Master Patient Index Duplicate Detection"
      subtitle="Scan active patient profiles to detect duplicate registrations and generate review tasks"
      maxWidth="lg"
      footer={
        <div className="flex items-center justify-between w-full">
          <Button variant="ghost" size="sm" onClick={onClose} disabled={isRunning}>
            {result ? 'Done' : 'Cancel'}
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleRunDetection}
            isLoading={isRunning}
            leftIcon={<ScanFace className="w-4 h-4 text-[#0ED2B0]" />}
          >
            {isRunning ? 'Analyzing Records...' : 'Execute Duplicate Scan'}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="rounded-2xl p-4 bg-gradient-to-r from-[#002654]/5 via-[#00A896]/10 to-[#0B3C78]/5 dark:from-[#002654]/40 dark:via-[#00A896]/20 dark:to-[#0B3C78]/30 border border-[#00A896]/20 text-xs text-slate-600 dark:text-slate-300 space-y-2">
          <div className="flex items-center gap-2 font-bold text-[#002654] dark:text-white">
            <Sparkles className="w-4 h-4 text-[#00A896]" />
            Additive Deterministic Scoring Model
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="p-2 rounded-lg bg-white/60 dark:bg-slate-800/60 border border-slate-200/50 dark:border-slate-700/50">
              <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                CNIC Hash Match:
              </span>{' '}
              +50 pts
            </div>
            <div className="p-2 rounded-lg bg-white/60 dark:bg-slate-800/60 border border-slate-200/50 dark:border-slate-700/50">
              <span className="font-semibold text-teal-700 dark:text-teal-300">
                Pakistani Phone Match:
              </span>{' '}
              +25 pts
            </div>
            <div className="p-2 rounded-lg bg-white/60 dark:bg-slate-800/60 border border-slate-200/50 dark:border-slate-700/50">
              <span className="font-semibold text-blue-700 dark:text-blue-300">
                Passport Match:
              </span>{' '}
              +30 pts
            </div>
            <div className="p-2 rounded-lg bg-white/60 dark:bg-slate-800/60 border border-slate-200/50 dark:border-slate-700/50">
              <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                Demographics Match:
              </span>{' '}
              +25 pts
            </div>
          </div>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 italic">
            Candidates scoring ≥ 50 create an actionable review task. Pairs with conflicting CNICs
            receive a -50 penalty.
          </p>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Detection Target Scope
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setMode('global')}
              className={`p-3 rounded-xl border text-left transition-all ${
                mode === 'global'
                  ? 'border-[#00A896] bg-[#00A896]/10 text-[#002654] dark:text-white font-bold ring-2 ring-[#00A896]/20'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111C2A] text-slate-600 dark:text-slate-400'
              }`}
            >
              <p className="text-xs">Global Scan</p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-normal mt-0.5">
                Scan all active, non-merged patients across the MPI
              </p>
            </button>

            <button
              type="button"
              onClick={() => setMode('single')}
              className={`p-3 rounded-xl border text-left transition-all ${
                mode === 'single'
                  ? 'border-[#00A896] bg-[#00A896]/10 text-[#002654] dark:text-white font-bold ring-2 ring-[#00A896]/20'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111C2A] text-slate-600 dark:text-slate-400'
              }`}
            >
              <p className="text-xs">Single Patient</p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-normal mt-0.5">
                Target matches for a specific patient record
              </p>
            </button>
          </div>
        </div>

        {mode === 'single' && (
          <Input
            label="Patient Record Identifier"
            placeholder="e.g. Enter patient record ID or paste from search"
            value={patientId}
            onChange={(e) => setPatientId(e.target.value)}
            required
          />
        )}

        {result && (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 space-y-2">
            <div className="flex items-center gap-2 font-bold text-emerald-900 dark:text-emerald-100">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Scan Completed Successfully
            </div>
            <p>{result.message}</p>
            <div className="flex gap-4 pt-1 font-semibold text-[11px]">
              <span>
                New Tasks Created: <strong>{result.tasksCreated}</strong>
              </span>
              <span>
                Existing Tasks Skipped: <strong>{result.tasksSkipped}</strong>
              </span>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
