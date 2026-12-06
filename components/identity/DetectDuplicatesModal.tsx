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
            leftIcon={<ScanFace className="w-4 h-4 text-hd-secondary" />}
          >
            {isRunning ? 'Analyzing Records...' : 'Execute Duplicate Scan'}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="rounded-2xl p-4 bg-gradient-to-r from-hd-primary/5 via-hd-secondary/10 to-hd-info/5 dark:from-hd-primary/40 dark:via-hd-secondary/20 dark:to-hd-info/30 border border-hd-secondary/20 text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary space-y-2">
          <div className="flex items-center gap-2 font-bold text-hd-primary dark:text-hd-primary-foreground">
            <Sparkles className="w-4 h-4 text-hd-secondary" />
            Additive Deterministic Scoring Model
          </div>
          <div className="grid grid-cols-2 gap-2 text-hd-caption">
            <div className="p-2 rounded-lg bg-hd-surface/60 dark:bg-hd-surface-muted/60 border border-hd-border/50 dark:border-hd-border/50">
              <span className="font-semibold text-hd-success dark:text-hd-success">
                CNIC Hash Match:
              </span>{' '}
              +50 pts
            </div>
            <div className="p-2 rounded-lg bg-hd-surface/60 dark:bg-hd-surface-muted/60 border border-hd-border/50 dark:border-hd-border/50">
              <span className="font-semibold text-hd-success dark:text-hd-success">
                Pakistani Phone Match:
              </span>{' '}
              +25 pts
            </div>
            <div className="p-2 rounded-lg bg-hd-surface/60 dark:bg-hd-surface-muted/60 border border-hd-border/50 dark:border-hd-border/50">
              <span className="font-semibold text-hd-info dark:text-hd-info">Passport Match:</span>{' '}
              +30 pts
            </div>
            <div className="p-2 rounded-lg bg-hd-surface/60 dark:bg-hd-surface-muted/60 border border-hd-border/50 dark:border-hd-border/50">
              <span className="font-semibold text-hd-info dark:text-hd-info">
                Demographics Match:
              </span>{' '}
              +25 pts
            </div>
          </div>
          <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary italic">
            Candidates scoring ≥ 50 create an actionable review task. Pairs with conflicting CNICs
            receive a -50 penalty.
          </p>
        </div>

        <div className="space-y-2">
          <label className="text-hd-caption font-semibold text-hd-text-secondary dark:text-hd-text-secondary">
            Detection Target Scope
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setMode('global')}
              className={`p-3 rounded-xl border text-left transition-all ${
                mode === 'global'
                  ? 'border-hd-secondary bg-hd-secondary/10 text-hd-primary dark:text-hd-primary-foreground font-bold ring-2 ring-hd-secondary/20'
                  : 'border-hd-border dark:border-hd-border bg-hd-surface dark:bg-hd-surface text-hd-text-secondary dark:text-hd-text-secondary'
              }`}
            >
              <p className="text-hd-caption">Global Scan</p>
              <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary font-normal mt-0.5">
                Scan all active, non-merged patients across the MPI
              </p>
            </button>

            <button
              type="button"
              onClick={() => setMode('single')}
              className={`p-3 rounded-xl border text-left transition-all ${
                mode === 'single'
                  ? 'border-hd-secondary bg-hd-secondary/10 text-hd-primary dark:text-hd-primary-foreground font-bold ring-2 ring-hd-secondary/20'
                  : 'border-hd-border dark:border-hd-border bg-hd-surface dark:bg-hd-surface text-hd-text-secondary dark:text-hd-text-secondary'
              }`}
            >
              <p className="text-hd-caption">Single Patient</p>
              <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary font-normal mt-0.5">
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
          <div className="p-4 rounded-xl bg-hd-success-background dark:bg-hd-success-background/40 border border-hd-success dark:border-hd-success text-hd-caption text-hd-success dark:text-hd-success space-y-2">
            <div className="flex items-center gap-2 font-bold text-hd-success dark:text-hd-success">
              <CheckCircle2 className="w-4 h-4 text-hd-success" />
              Scan Completed Successfully
            </div>
            <p>{result.message}</p>
            <div className="flex gap-4 pt-1 font-semibold text-hd-caption">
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
