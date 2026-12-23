'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Switch } from '@/components/ui/Switch';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Table } from '@/components/ui/Table';
import { TableDataLoader } from '@/components/ui/DataLoader';
import { EmptyState, ErrorState, PageHeader } from '@/components/ui/States';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { categoryService, type PractitionerCategoryRecord } from '@/services/categoryService';
import { getErrorReferenceLabel, getUserFacingErrorMessage } from '@/lib/errorMessage';
import { RefreshCw, Sliders, Tags } from 'lucide-react';

export default function PractitionerCategoriesPage() {
  const { isSuperAdmin } = useAuth();
  const { success, error: toastError } = useToast();

  const [categories, setCategories] = useState<PractitionerCategoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadErrorRef, setLoadErrorRef] = useState<string | null>(null);

  const [editing, setEditing] = useState<PractitionerCategoryRecord | null>(null);
  const [draft, setDraft] = useState<{
    canPrescribeMedicines: boolean;
    canOrderLabTests: boolean;
    canRecordDiagnoses: boolean;
    canWriteClinicalNotes: boolean;
  }>({
    canPrescribeMedicines: false,
    canOrderLabTests: false,
    canRecordDiagnoses: false,
    canWriteClinicalNotes: false,
  });
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [statusTarget, setStatusTarget] = useState<{
    category: PractitionerCategoryRecord;
    nextActive: boolean;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    setLoadErrorRef(null);
    try {
      const list = await categoryService.getCategories();
      setCategories(list);
    } catch (err) {
      setLoadError(getUserFacingErrorMessage(err));
      setLoadErrorRef(getErrorReferenceLabel(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  const openEditor = (cat: PractitionerCategoryRecord) => {
    setEditing(cat);
    setDraft({
      canPrescribeMedicines: cat.canPrescribeMedicines,
      canOrderLabTests: cat.canOrderLabTests,
      canRecordDiagnoses: cat.canRecordDiagnoses,
      canWriteClinicalNotes: cat.canWriteClinicalNotes,
    });
  };

  const handleConfirmSave = async (reason: string) => {
    if (!editing) return;
    setSaving(true);
    try {
      const updated = await categoryService.updateCapabilities(editing.code, {
        ...draft,
        reason,
      });
      setCategories((prev) => prev.map((item) => (item.code === updated.code ? updated : item)));
      success('Capabilities Updated', `Updated clinical capabilities for ${editing.display}.`);
      setConfirmOpen(false);
      setEditing(null);
    } catch (err) {
      const ref = getErrorReferenceLabel(err);
      const msg = getUserFacingErrorMessage(err);
      toastError('Update Failed', ref ? `${msg} (${ref})` : msg);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmStatusSave = async (reason: string) => {
    if (!statusTarget) return;
    setSaving(true);
    try {
      const updated = await categoryService.updateStatus(statusTarget.category.code, {
        active: statusTarget.nextActive,
        reason,
      });
      setCategories((prev) => prev.map((item) => (item.code === updated.code ? updated : item)));
      success(
        'Category Status Updated',
        `${updated.display} is now ${updated.active ? 'Active' : 'Inactive'}.`
      );
      setStatusTarget(null);
    } catch (err) {
      const ref = getErrorReferenceLabel(err);
      const msg = getUserFacingErrorMessage(err);
      toastError('Update Failed', ref ? `${msg} (${ref})` : msg);
    } finally {
      setSaving(false);
    }
  };

  const renderCapBadge = (allowed: boolean) => (
    <Badge variant={allowed ? 'active' : 'blocked'} size="sm">
      {allowed ? 'Allowed' : 'Restricted'}
    </Badge>
  );

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-2.5">
            <Tags className="w-5 h-5 text-hd-secondary mt-1" />
            <div>
              <PageHeader title="Practitioner Categories & Capabilities" />
              <p className="text-hd-caption text-hd-text-secondary mt-0.5">
                {isSuperAdmin
                  ? 'Manage category-level clinical write capabilities enforced on the backend.'
                  : 'Read-only view of clinical capabilities by practitioner category.'}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadCategories()}
            isLoading={loading}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>

        <div className="bg-hd-surface rounded-2xl border border-hd-border shadow-hd-floating overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <thead className="bg-hd-background dark:bg-hd-surface-muted">
                <tr className="border-b border-hd-border text-hd-caption font-bold uppercase tracking-wider text-hd-primary dark:text-hd-info">
                  <th className="py-3.5 px-5">Category</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Prescribe Medicines</th>
                  <th className="py-3.5 px-4">Order Lab Tests</th>
                  <th className="py-3.5 px-4">Record Diagnoses</th>
                  <th className="py-3.5 px-4">Clinical Notes</th>
                  {isSuperAdmin && <th className="py-3.5 px-5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-hd-border text-hd-caption">
                {loadError ? (
                  <tr>
                    <td colSpan={isSuperAdmin ? 7 : 6} className="p-hd-16">
                      <ErrorState onRetry={() => void loadCategories()}>
                        <>
                          <span className="block">{loadError}</span>
                          {loadErrorRef && (
                            <span className="block text-hd-caption opacity-90">{loadErrorRef}</span>
                          )}
                        </>
                      </ErrorState>
                    </td>
                  </tr>
                ) : loading ? (
                  <TableDataLoader
                    colSpan={isSuperAdmin ? 7 : 6}
                    message="Loading practitioner categories..."
                  />
                ) : categories.length === 0 ? (
                  <tr>
                    <td colSpan={isSuperAdmin ? 7 : 6} className="p-hd-16">
                      <EmptyState>
                        No practitioner categories are currently configured.
                      </EmptyState>
                    </td>
                  </tr>
                ) : (
                  categories.map((cat) => (
                    <tr key={cat.code} className="hover:bg-hd-background/70">
                      <td className="py-3.5 px-5">
                        <p className="font-bold text-hd-text-primary">{cat.display}</p>
                        <p className="font-mono text-hd-text-secondary">{cat.code}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <Badge variant={cat.active ? 'active' : 'blocked'} size="sm">
                            {cat.active ? 'Active' : 'Inactive'}
                          </Badge>
                          {isSuperAdmin && (
                            <Switch
                              checked={cat.active}
                              onChange={(checked: boolean) =>
                                setStatusTarget({ category: cat, nextActive: checked })
                              }
                              aria-label={`Toggle active status for ${cat.display}`}
                            />
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">{renderCapBadge(cat.canPrescribeMedicines)}</td>
                      <td className="py-3.5 px-4">{renderCapBadge(cat.canOrderLabTests)}</td>
                      <td className="py-3.5 px-4">{renderCapBadge(cat.canRecordDiagnoses)}</td>
                      <td className="py-3.5 px-4">{renderCapBadge(cat.canWriteClinicalNotes)}</td>
                      {isSuperAdmin && (
                        <td className="py-3.5 px-5 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditor(cat)}
                            leftIcon={<Sliders className="w-3.5 h-3.5" />}
                          >
                            Edit Capabilities
                          </Button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </Table>
          </div>
        </div>

        {isSuperAdmin && editing && (
          <Modal
            isOpen={!confirmOpen}
            onClose={() => setEditing(null)}
            title={`Edit Capabilities: ${editing.display}`}
            subtitle={`Category code: ${editing.code}`}
            maxWidth="md"
            footer={
              <>
                <Button variant="outline" size="sm" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" onClick={() => setConfirmOpen(true)}>
                  Review & Confirm Change
                </Button>
              </>
            }
          >
            <div className="space-y-4">
              <p className="text-hd-caption text-hd-text-secondary">
                Changes take effect immediately for all practitioners under this category. Disabling
                a capability blocks matching writes with a clinical capability error.
              </p>

              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-xl border border-hd-border">
                  <span className="font-semibold text-hd-body-small text-hd-text-primary">
                    Can prescribe medicines
                  </span>
                  <Switch
                    checked={draft.canPrescribeMedicines}
                    onChange={(checked: boolean) =>
                      setDraft((prev) => ({ ...prev, canPrescribeMedicines: checked }))
                    }
                    aria-label="Toggle can prescribe medicines"
                  />
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl border border-hd-border">
                  <span className="font-semibold text-hd-body-small text-hd-text-primary">
                    Can order lab tests
                  </span>
                  <Switch
                    checked={draft.canOrderLabTests}
                    onChange={(checked: boolean) =>
                      setDraft((prev) => ({ ...prev, canOrderLabTests: checked }))
                    }
                    aria-label="Toggle can order lab tests"
                  />
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl border border-hd-border">
                  <span className="font-semibold text-hd-body-small text-hd-text-primary">
                    Can record diagnoses
                  </span>
                  <Switch
                    checked={draft.canRecordDiagnoses}
                    onChange={(checked: boolean) =>
                      setDraft((prev) => ({ ...prev, canRecordDiagnoses: checked }))
                    }
                    aria-label="Toggle can record diagnoses"
                  />
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl border border-hd-border">
                  <span className="font-semibold text-hd-body-small text-hd-text-primary">
                    Can write clinical notes
                  </span>
                  <Switch
                    checked={draft.canWriteClinicalNotes}
                    onChange={(checked: boolean) =>
                      setDraft((prev) => ({ ...prev, canWriteClinicalNotes: checked }))
                    }
                    aria-label="Toggle can write clinical notes"
                  />
                </div>
              </div>
            </div>
          </Modal>
        )}

        {isSuperAdmin && editing && (
          <ConfirmDialog
            isOpen={confirmOpen}
            onClose={() => setConfirmOpen(false)}
            onConfirm={handleConfirmSave}
            isLoading={saving}
            type="warning"
            title={`Confirm Capability Update: ${editing.display}`}
            description={`Prescribing: ${draft.canPrescribeMedicines ? 'Allowed' : 'Restricted'}, Labs: ${draft.canOrderLabTests ? 'Allowed' : 'Restricted'}, Diagnoses: ${draft.canRecordDiagnoses ? 'Allowed' : 'Restricted'}, Clinical Notes: ${draft.canWriteClinicalNotes ? 'Allowed' : 'Restricted'}. Backend authorization rules will update immediately for all practitioners in this category.`}
            confirmLabel="Save Capabilities"
            requireReason
            reasonMinLength={10}
            reasonMaxLength={1000}
            reasonPlaceholder="Enter regulatory or clinical justification (min 10 characters)..."
          />
        )}
        {isSuperAdmin && statusTarget && (
          <ConfirmDialog
            isOpen={Boolean(statusTarget)}
            onClose={() => setStatusTarget(null)}
            onConfirm={handleConfirmStatusSave}
            isLoading={saving}
            type="warning"
            title={`${statusTarget.nextActive ? 'Enable' : 'Disable'} Category: ${statusTarget.category.display}`}
            description={
              statusTarget.nextActive
                ? 'Enabling this category allows new doctors to register under it and existing practitioners to switch to it.'
                : 'Disabling this category hides it from registration and blocks new selections. Existing practitioners in this category are not blocked.'
            }
            confirmLabel={statusTarget.nextActive ? 'Enable Category' : 'Disable Category'}
            requireReason
            reasonMinLength={10}
            reasonMaxLength={1000}
            reasonPlaceholder="Enter administrative reason (min 10 characters)..."
          />
        )}
      </div>
    </AdminLayout>
  );
}
