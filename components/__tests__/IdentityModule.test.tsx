import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ReviewTasksQueue } from '../identity/ReviewTasksQueue';
import { ComparisonModal } from '../identity/ComparisonModal';
import { MergePatientsModal } from '../identity/MergePatientsModal';
import { MoveRecordModal } from '../identity/MoveRecordModal';
import { MergeHistoryModal } from '../identity/MergeHistoryModal';
import { DetectDuplicatesModal } from '../identity/DetectDuplicatesModal';
import { IdentityReviewTask } from '@/types/identity';
import * as useAuthModule from '@/hooks/useAuth';
import * as useToastModule from '@/hooks/useToast';
import * as identityServiceModule from '@/services/identityService';

const mockTask: IdentityReviewTask = {
  id: 'task-100',
  primaryPatientId: '550e8400-e29b-41d4-a716-446655440001',
  candidatePatientId: '550e8400-e29b-41d4-a716-446655440002',
  matchScore: 85,
  matchReason: {
    cnicMatch: true,
    phoneMatch: true,
    demographicMatch: true,
  },
  status: 'open',
  createdAt: '2026-11-18T10:00:00Z',
  primaryPatient: {
    id: '550e8400-e29b-41d4-a716-446655440001',
    givenName: 'Muhammad',
    familyName: 'Ahmed',
    birthDate: '1992-06-15',
    gender: 'male',
    userId: 'user-001',
    identifiers: [
      { id: 'ident-1', idType: 'cnic_hash', value: '4210112345671' },
      { id: 'ident-2', idType: 'phone', value: '+923001234567' },
    ],
  },
  candidatePatient: {
    id: '550e8400-e29b-41d4-a716-446655440002',
    givenName: 'Mohammad',
    familyName: 'Ahmed',
    birthDate: '1992-06-15',
    gender: 'male',
    userId: null,
    identifiers: [
      { id: 'ident-3', idType: 'cnic_hash', value: '4210112345671' },
      { id: 'ident-4', idType: 'phone', value: '+923001234567' },
    ],
  },
};

describe('Identity Module Components', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(useAuthModule, 'useAuth').mockReturnValue({
      user: {
        id: 'adm-01',
        name: 'Super Admin',
        email: 'admin@healthdastaan.com',
        role: 'super_admin',
        createdAt: '2026-01-01',
      },
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      logout: vi.fn(),
      hasRole: vi.fn().mockReturnValue(true),
      canAccessRoute: vi.fn().mockReturnValue(true),
      isSuperAdmin: true,
    });
    vi.spyOn(useToastModule, 'useToast').mockReturnValue({
      toasts: [],
      showToast: vi.fn(),
      removeToast: vi.fn(),
      success: vi.fn(),
      error: vi.fn(),
      warning: vi.fn(),
      info: vi.fn(),
    });
  });

  describe('ReviewTasksQueue', () => {
    it('renders tasks with primary and candidate demographics, score, and action buttons', () => {
      const onOpenComparison = vi.fn();
      const onRefresh = vi.fn();

      render(
        <ReviewTasksQueue
          tasks={[mockTask]}
          total={1}
          totalPages={1}
          currentPage={1}
          onPageChange={vi.fn()}
          statusFilter="open"
          onStatusFilterChange={vi.fn()}
          patientIdSearch=""
          onPatientIdSearchChange={vi.fn()}
          loading={false}
          onRefresh={onRefresh}
          onOpenComparison={onOpenComparison}
          onOpenDetectModal={vi.fn()}
          canDetect={true}
        />
      );

      expect(screen.getByText('Muhammad Ahmed')).toBeInTheDocument();
      expect(screen.getByText('Mohammad Ahmed')).toBeInTheDocument();
      expect(screen.getByText('85 / 100')).toBeInTheDocument();
      expect(screen.getByText('CNIC (+50)')).toBeInTheDocument();
      expect(screen.getByText('Phone (+25)')).toBeInTheDocument();

      const compareBtn = screen.getByRole('button', { name: /Compare & Resolve/i });
      fireEvent.click(compareBtn);
      expect(onOpenComparison).toHaveBeenCalledWith(mockTask);
    });

    it('renders empty state when no review tasks exist', () => {
      render(
        <ReviewTasksQueue
          tasks={[]}
          total={0}
          totalPages={1}
          currentPage={1}
          onPageChange={vi.fn()}
          statusFilter="open"
          onStatusFilterChange={vi.fn()}
          patientIdSearch=""
          onPatientIdSearchChange={vi.fn()}
          loading={false}
          onRefresh={vi.fn()}
          onOpenComparison={vi.fn()}
          onOpenDetectModal={vi.fn()}
          canDetect={true}
        />
      );

      expect(screen.getByText('No identity review tasks found')).toBeInTheDocument();
    });
  });

  describe('ComparisonModal', () => {
    it('renders side-by-side comparison with masked identifiers and resolution controls', () => {
      const onResolve = vi.fn();
      render(
        <ComparisonModal
          isOpen={true}
          onClose={vi.fn()}
          task={mockTask}
          onResolve={onResolve}
          isProcessing={false}
          canResolve={true}
        />
      );

      expect(screen.getByText('Duplicate Candidate Identity Comparison')).toBeInTheDocument();
      expect(screen.getByText('Primary Patient Record (A)')).toBeInTheDocument();
      expect(screen.getByText('Candidate Duplicate (B)')).toBeInTheDocument();

      expect(screen.getAllByText('42101-*******-1')).toHaveLength(2);

      expect(screen.getByRole('button', { name: /Confirm Same \(Merge\)/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Confirm Different/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Dismiss/i })).toBeInTheDocument();
    });
  });

  describe('MergePatientsModal', () => {
    it('validates required fields and allows swapping source and target', async () => {
      render(
        <MergePatientsModal
          isOpen={true}
          onClose={vi.fn()}
          onSuccess={vi.fn()}
          initialSourceId="pat-src-1"
          initialTargetId="pat-tgt-2"
        />
      );

      expect(screen.getByText('Patient Record Merge Tool')).toBeInTheDocument();

      const swapBtn = screen.getByRole('button', { name: /Swap Source & Target/i });
      fireEvent.click(swapBtn);

      const proceedBtn = screen.getByRole('button', { name: /Proceed to Confirmation/i });
      fireEvent.click(proceedBtn);

      expect(
        screen.getByText('A detailed clinical merge reason of at least 5 characters is required.')
      ).toBeInTheDocument();
    });
  });

  describe('MoveRecordModal', () => {
    it('renders clinical resource types and encounter cascade notice', () => {
      render(
        <MoveRecordModal
          isOpen={true}
          onClose={vi.fn()}
          onSuccess={vi.fn()}
          initialSourcePatientId="pat-1"
        />
      );

      expect(screen.getByText('Move Mislinked Clinical Record')).toBeInTheDocument();
      expect(screen.getByText('Encounter Relinking Cascade Rule')).toBeInTheDocument();
      expect(
        screen.getByLabelText(/Source Patient Record UUID \(Current Owner\)/i)
      ).toBeInTheDocument();
    });
  });

  describe('MergeHistoryModal', () => {
    it('renders patient correction history and provides undo button for Super Admin', async () => {
      vi.spyOn(identityServiceModule.identityService, 'getMergeHistory').mockResolvedValueOnce({
        items: [
          {
            id: 'merge-hist-99',
            patientId: 'pat-10',
            otherPatientId: 'pat-20',
            action: 'merge',
            reason: 'Accidental dual registration consolidated',
            doneByUserId: 'admin-super',
            createdAt: '2026-11-17T12:00:00Z',
          },
        ],
        total: 1,
        totalPages: 1,
      });

      render(<MergeHistoryModal isOpen={true} onClose={vi.fn()} initialPatientId="pat-10" />);

      expect(screen.getByText('Patient Identity & Merge Correction History')).toBeInTheDocument();

      await waitFor(() => {
        expect(screen.getByText('Accidental dual registration consolidated')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Undo Merge/i })).toBeInTheDocument();
      });
    });
  });

  describe('DetectDuplicatesModal', () => {
    it('allows toggling between global scan and single patient scan', () => {
      render(<DetectDuplicatesModal isOpen={true} onClose={vi.fn()} onSuccess={vi.fn()} />);

      expect(screen.getByText('Run Master Patient Index Duplicate Detection')).toBeInTheDocument();
      expect(screen.getByText('Global Scan')).toBeInTheDocument();

      const singlePatientBtn = screen.getByText('Single Patient');
      fireEvent.click(singlePatientBtn);

      expect(screen.getByLabelText(/Patient Record UUID/i)).toBeInTheDocument();
    });
  });
});
