'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { EmptyState, ErrorState, PageHeader } from '@/components/ui/States';
import { StatusChip } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SearchInput } from '@/components/ui/SearchInput';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Select } from '@/components/ui/Select';
import { Modal } from '@/components/ui/Modal';
import { DataLoader } from '@/components/ui/DataLoader';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { getUrlIntParam, getUrlParam, syncUrlParams } from '@/lib/urlPagination';
import { useToast } from '@/hooks/useToast';
import { useAuth } from '@/hooks/useAuth';
import { verificationService } from '@/services/verificationService';
import messages from '@/messages/en.json';
import { PractitionerApplication, CredentialDocument } from '@/types/verification';
import { formatDate, formatTimeAgo, formatFileSize, getInitials } from '@/lib/utils';
import {
  FileText,
  Building2,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  Clock,
  Eye,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';
import { getErrorReferenceLabel, getUserFacingErrorMessage } from '@/lib/errorMessage';

export default function VerificationPage() {
  const { user: currentAdmin } = useAuth();
  const { success, error: toastError, info } = useToast();

  const [applications, setApplications] = useState<PractitionerApplication[]>([]);
  const [page, setPage] = useState(() => getUrlIntParam('page', 1));
  const [limit, setLimit] = useState(() => getUrlIntParam('limit', 20));
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [statusTab, setStatusTab] = useState<'pending' | 'approved' | 'rejected' | 'all'>(
    () => getUrlParam('status', 'pending') as 'pending' | 'approved' | 'rejected' | 'all'
  );
  const [searchQuery, setSearchQuery] = useState(() => getUrlParam('search', ''));

  // Selected for review
  const [selectedApp, setSelectedApp] = useState<PractitionerApplication | null>(null);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [activeDocumentPreview, setActiveDocumentPreview] = useState<CredentialDocument | null>(
    null
  );
  const [pmdcCheckedBox, setPmdcCheckedBox] = useState(false);
  const [qualificationMatchedBox, setQualificationMatchedBox] = useState(false);
  const [pmdcCheckNote, setPmdcCheckNote] = useState('');
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Rejection modal
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectCategory, setRejectCategory] = useState<
    'invalid_pmdc' | 'expired_credentials' | 'name_mismatch' | 'forged_document' | 'other'
  >('invalid_pmdc');
  const [isSubmittingDecision, setIsSubmittingDecision] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    syncUrlParams({ page, limit, status: statusTab, search: searchQuery });
    try {
      const res = await verificationService.getApplicationsPaged(page, limit, statusTab);
      setApplications(res.items);
      setTotal(res.total);
      setTotalPages(res.totalPages);
    } catch {
      setLoadFailed(true);
      toastError('Error', 'Failed to load verification applications');
    } finally {
      setLoading(false);
    }
  }, [page, limit, statusTab, searchQuery, toastError]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const data = await verificationService.getApplications(statusTab);
      setApplications(data);
      info('Applications Refreshed', 'Latest practitioner verification requests loaded.');
    } catch {
      toastError('Refresh Failed', 'Unable to refresh verification applications.');
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const openApplicationReview = async (app: PractitionerApplication) => {
    setSelectedApp(app);
    setActiveDocumentPreview(null);
    setPmdcCheckedBox(Boolean(app.pmdcRegisterCheckedAt));
    setQualificationMatchedBox(false);
    setPmdcCheckNote('');
    setReviewModalOpen(true);
    setLoadingDetail(true);
    try {
      const detail = await verificationService.getApplicationById(app.id);
      if (detail) {
        setSelectedApp(detail);
        if (detail.pmdcRegisterCheckedAt) {
          setPmdcCheckedBox(true);
        }
      }
    } catch {
      // Keep list summary cleanly when detail endpoint fails or returns partial data
    } finally {
      setLoadingDetail(false);
    }
  };

  const requiresReg = selectedApp?.requiresRegistrationNumber !== false;

  const handleApprove = async () => {
    if (!selectedApp || !pmdcCheckedBox || !qualificationMatchedBox) return;
    setIsSubmittingDecision(true);
    try {
      if (requiresReg && !selectedApp.pmdcRegisterCheckedAt) {
        const checkReason =
          pmdcCheckNote.trim().length >= 10
            ? pmdcCheckNote.trim()
            : `Manual PMDC public register verification for registration ${selectedApp.pmdcNumber}.`;
        const authority = (selectedApp.medicalCouncilState || '').toUpperCase();
        if (authority === 'PMDC' || authority === 'NOT PROVIDED') {
          await verificationService.recordPmdcRegisterCheck(selectedApp.id, checkReason);
        }
      }

      const updated = await verificationService.approveApplication(
        selectedApp.id,
        currentAdmin?.name || 'Name not set',
        requiresReg
          ? 'Verified against PMDC active council registry.'
          : 'Degree and category credentials verified.'
      );

      setApplications((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setSelectedApp(updated);

      success(
        'Practitioner Approved',
        `${selectedApp.fullName} has been granted clinical practice rights.`
      );
      setReviewModalOpen(false);
    } catch (err) {
      const ref = getErrorReferenceLabel(err);
      const msg = getUserFacingErrorMessage(err, 'Failed to approve application');
      toastError('Error', ref ? `${msg} (${ref})` : msg);
    } finally {
      setIsSubmittingDecision(false);
    }
  };

  const handleReject = async (reason: string) => {
    if (!selectedApp) return;

    setIsSubmittingDecision(true);
    try {
      const updated = await verificationService.rejectApplication(
        selectedApp.id,
        reason,
        rejectCategory,
        currentAdmin?.name || 'Admin'
      );

      setApplications((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setSelectedApp(updated);

      info(
        'Application Rejected',
        `The practitioner application for ${selectedApp.fullName} was rejected.`
      );
      setRejectModalOpen(false);
      setReviewModalOpen(false);
    } catch {
      toastError('Error', 'Failed to reject application');
    } finally {
      setIsSubmittingDecision(false);
    }
  };

  const filteredApps = applications.filter((app) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      app.fullName.toLowerCase().includes(q) ||
      app.pmdcNumber.toLowerCase().includes(q) ||
      app.specialization.toLowerCase().includes(q) ||
      app.clinicHospitalName.toLowerCase().includes(q)
    );
  });

  const pendingCount = applications.filter((a) => a.status === 'pending').length;

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <PageHeader title="Practitioner Verification" />
            <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary mt-0.5">
              Review doctor credentials, medical licenses, and hospital affiliations
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-hd-caption font-semibold px-3 py-1.5 rounded-lg bg-hd-warning/10 dark:bg-hd-warning/20 border border-hd-warning/20 dark:border-hd-warning/30 text-hd-warning dark:text-hd-warning shadow-sm flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-hd-warning dark:text-hd-warning" />
              Pending Review: <strong>{pendingCount}</strong>
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              isLoading={isRefreshing}
              leftIcon={
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              }
              className="dark:bg-hd-surface dark:border-hd-border dark:text-hd-info dark:hover:bg-hd-surface-muted shadow-sm"
            >
              Refresh
            </Button>
          </div>
        </div>

        {/* Filter Controls Bar */}
        <div className="bg-hd-surface dark:bg-hd-surface p-4 rounded-2xl border border-hd-border/80 dark:border-hd-border shadow-hd-floating flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Tab Navigation */}
          <div
            role="tablist"
            aria-label="Verification status filter"
            className="flex items-center gap-1 bg-hd-background dark:bg-hd-surface-muted p-1 rounded-xl border border-hd-border/80 dark:border-hd-border"
          >
            {(['pending', 'approved', 'rejected', 'all'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={statusTab === tab}
                onClick={() => setStatusTab(tab)}
                className={`min-h-hd-target px-3 py-1.5 rounded-lg text-hd-caption font-bold transition-all capitalize focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hd-focus-ring ${
                  statusTab === tab
                    ? 'bg-hd-surface dark:bg-hd-primary text-hd-primary dark:text-hd-primary-foreground shadow-sm border border-transparent dark:border-hd-border/10'
                    : 'text-hd-text-secondary dark:text-hd-info hover:text-hd-primary dark:hover:text-hd-primary-foreground'
                }`}
              >
                {tab === 'pending'
                  ? `Awaiting approval (${pendingCount})`
                  : tab === 'all'
                    ? 'All Applications'
                    : tab}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <SearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search by doctor name, license #, hospital..."
            className="md:w-80"
          />
        </div>

        {/* Application Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {loadFailed ? (
            <ErrorState onRetry={() => void fetchApplications()}>
              This list could not be loaded.
            </ErrorState>
          ) : loading ? (
            <div className="col-span-full bg-hd-surface dark:bg-hd-surface rounded-2xl border border-hd-border/80 dark:border-hd-border">
              <DataLoader message="Loading practitioner credential applications..." />
            </div>
          ) : filteredApps.length === 0 ? (
            <div className="col-span-full py-16 text-center text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary bg-hd-surface dark:bg-hd-surface rounded-2xl border border-hd-border/80 dark:border-hd-border">
              <EmptyState>No practitioner applications found under this status filter.</EmptyState>
            </div>
          ) : (
            filteredApps.map((app) => {
              const isPending = app.status === 'pending';
              const isApproved = app.status === 'approved';

              return (
                <div
                  key={app.id}
                  className="relative bg-hd-surface dark:bg-hd-surface rounded-2xl p-5 border border-hd-border/80 dark:border-hd-border shadow-hd-floating hover:shadow-hd-floating transition-all flex flex-col justify-between"
                >
                  {/* Left-hand vertical clinical accent bar */}
                  <div
                    className={`absolute left-0 top-0 bottom-0 w-1.5 rounded-l-2xl ${
                      isApproved ? 'bg-hd-success' : isPending ? 'bg-hd-secondary' : 'bg-hd-danger'
                    }`}
                  />

                  <div className="space-y-4 pl-1.5">
                    {/* Header */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-hd-primary text-hd-primary-foreground flex items-center justify-center font-bold text-hd-caption shadow-sm">
                          {getInitials(app.fullName)}
                        </div>
                        <div>
                          <h4 className="text-hd-body-small font-bold text-hd-text-primary dark:text-hd-text-primary">
                            {app.fullName}
                          </h4>
                          <p className="text-hd-caption font-medium text-hd-secondary dark:text-hd-secondary">
                            {app.specialization}
                          </p>
                        </div>
                      </div>

                      <StatusChip domain="Doctor verification" value={app.status} />
                    </div>

                    {/* Metadata details */}
                    <div className="space-y-2 text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary">
                      <div className="p-2.5 rounded-lg bg-hd-background dark:bg-hd-surface-muted border border-hd-border/70 dark:border-hd-border space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-hd-text-secondary dark:text-hd-text-secondary">
                            Medical License (PMDC):
                          </span>
                          <span className="font-mono font-bold text-hd-primary dark:text-hd-info">
                            {app.pmdcNumber}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-hd-text-secondary dark:text-hd-text-secondary">
                            Experience:
                          </span>
                          <span className="font-semibold text-hd-text-primary dark:text-hd-text-primary">
                            {app.yearsOfExperience} Years
                          </span>
                        </div>
                      </div>

                      <div className="flex items-start gap-1.5 text-hd-text-secondary dark:text-hd-text-secondary">
                        <Building2 className="w-3.5 h-3.5 text-hd-text-secondary dark:text-hd-text-secondary shrink-0 mt-0.5" />
                        <span className="truncate">{app.clinicHospitalName}</span>
                      </div>

                      <div className="flex items-center gap-1.5 text-hd-text-secondary dark:text-hd-text-secondary text-hd-caption">
                        <Clock className="w-3.5 h-3.5 text-hd-text-secondary dark:text-hd-text-secondary" />
                        <span>
                          Submitted{' '}
                          {app.submittedAt ? formatTimeAgo(app.submittedAt) : 'Not provided'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Footer Action */}
                  <div className="mt-5 pt-3 border-t border-hd-border dark:border-hd-border flex items-center justify-between gap-2 pl-1.5">
                    <span className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary">
                      {app.documents.length} document(s) uploaded
                    </span>

                    <Button
                      variant={isPending ? 'primary' : 'outline'}
                      size="sm"
                      onClick={() => void openApplicationReview(app)}
                      rightIcon={<Eye className="w-3.5 h-3.5" />}
                    >
                      {isPending ? 'Inspect & Verify' : 'View Credentials'}
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <PaginationBar
          page={page}
          limit={limit}
          total={total}
          totalPages={totalPages}
          loading={loading}
          onPageChange={setPage}
          onLimitChange={(next) => {
            setLimit(next);
            setPage(1);
          }}
        />

        {/* Full Credential Review Modal */}
        {selectedApp && (
          <Modal
            isOpen={reviewModalOpen}
            onClose={() => setReviewModalOpen(false)}
            title={`Practitioner Credential Review: ${selectedApp.fullName}`}
            subtitle={`PMDC Registration: ${selectedApp.pmdcNumber} • ${selectedApp.specialization}`}
            maxWidth="2xl"
            footer={
              <div className="flex items-center justify-between w-full">
                <div className="text-hd-caption text-hd-text-secondary">
                  Status:{' '}
                  <strong className="text-hd-primary uppercase">{selectedApp.status}</strong>
                </div>

                <div className="flex items-center gap-2.5">
                  {selectedApp.status === 'pending' ? (
                    <>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => setRejectModalOpen(true)}
                        leftIcon={<XCircle className="w-4 h-4" />}
                        disabled={isSubmittingDecision}
                      >
                        Reject Application
                      </Button>
                      <Button
                        variant="success"
                        size="sm"
                        onClick={handleApprove}
                        disabled={!pmdcCheckedBox || !qualificationMatchedBox || loadingDetail}
                        leftIcon={<CheckCircle2 className="w-4 h-4" />}
                        isLoading={isSubmittingDecision}
                      >
                        Approve PMDC Credentials
                      </Button>
                    </>
                  ) : (
                    <Button variant="outline" size="sm" onClick={() => setReviewModalOpen(false)}>
                      Close
                    </Button>
                  )}
                </div>
              </div>
            }
          >
            <div className="space-y-6">
              {/* Doctor Highlights */}
              <div className="p-4 rounded-xl bg-hd-background dark:bg-hd-surface-muted border border-hd-border dark:border-hd-border grid grid-cols-1 md:grid-cols-2 gap-4 text-hd-caption">
                <div>
                  <p className="text-hd-text-secondary dark:text-hd-text-secondary">
                    Medical Council Registry & Category
                  </p>
                  <p className="font-bold text-hd-primary dark:text-hd-info text-hd-body-small mt-0.5">
                    {selectedApp.medicalCouncilState} •{' '}
                    {selectedApp.category || selectedApp.specialization}
                  </p>
                  {selectedApp.requiresRegistrationNumber !== false && (
                    <a
                      href="https://pmdc.pk/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 mt-1 text-hd-caption font-semibold text-hd-secondary hover:underline"
                    >
                      <span>Search public PMDC register (opens in new tab)</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
                <div>
                  <p className="text-hd-text-secondary dark:text-hd-text-secondary">
                    Registration & Clinical Review
                  </p>
                  <p className="font-mono font-bold text-hd-text-primary dark:text-hd-text-primary text-hd-body-small mt-0.5">
                    {selectedApp.pmdcNumber}
                  </p>
                  {selectedApp.status === 'approved' && (
                    <p className="text-hd-caption text-hd-success font-semibold mt-0.5">
                      Approved by {selectedApp.reviewedByAdminName || 'Name not set'}
                    </p>
                  )}
                </div>

                <div className="md:col-span-2 pt-2 border-t border-hd-border dark:border-hd-border space-y-2">
                  <p className="text-hd-text-secondary dark:text-hd-text-secondary">
                    Degrees, Qualifications & Specializations
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedApp.qualifications.length === 0 && (
                      <span className="text-hd-caption text-hd-text-secondary">
                        No qualifications listed
                      </span>
                    )}
                    {selectedApp.qualifications.map((qual, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-md bg-hd-surface dark:bg-hd-surface border border-hd-border dark:border-hd-border text-hd-caption font-semibold text-hd-primary dark:text-hd-info"
                      >
                        {qual}
                      </span>
                    ))}
                    {selectedApp.specializations?.map((spec, idx) => (
                      <span
                        key={`spec-${idx}`}
                        className="px-2.5 py-1 rounded-md bg-hd-info-background dark:bg-hd-info-background/50 border border-hd-info/40 text-hd-caption font-semibold text-hd-info"
                      >
                        {spec}
                      </span>
                    ))}
                  </div>
                </div>

                {selectedApp.status === 'pending' && (
                  <div className="md:col-span-2 p-3.5 rounded-xl bg-hd-surface dark:bg-hd-surface border border-hd-border space-y-3">
                    <p className="text-hd-caption font-bold uppercase tracking-wider text-hd-primary dark:text-hd-info">
                      Verification Checklist (Required before Approval)
                    </p>
                    <label className="flex items-start gap-2.5 cursor-pointer text-hd-body-small text-hd-text-primary">
                      <input
                        id="check-pmdc-register"
                        type="checkbox"
                        checked={pmdcCheckedBox}
                        onChange={(e) => setPmdcCheckedBox(e.target.checked)}
                        className="mt-1 h-4 w-4 accent-hd-secondary"
                      />
                      <span>
                        {selectedApp.requiresRegistrationNumber !== false
                          ? 'PMDC number checked on the public register'
                          : 'Degree verified'}
                      </span>
                    </label>
                    <label className="flex items-start gap-2.5 cursor-pointer text-hd-body-small text-hd-text-primary">
                      <input
                        id="check-cat-qual-match"
                        type="checkbox"
                        checked={qualificationMatchedBox}
                        onChange={(e) => setQualificationMatchedBox(e.target.checked)}
                        className="mt-1 h-4 w-4 accent-hd-secondary"
                      />
                      <span>Category and qualification match uploaded credentials</span>
                    </label>
                    <div className="space-y-1">
                      <label
                        htmlFor="pmdc-check-note"
                        className="block text-hd-caption font-semibold text-hd-text-secondary"
                      >
                        Verification note (optional; min 10 chars if overridden)
                      </label>
                      <input
                        id="pmdc-check-note"
                        type="text"
                        value={pmdcCheckNote}
                        onChange={(e) => setPmdcCheckNote(e.target.value)}
                        placeholder="Confirmed active PMDC status and matching credentials on register"
                        className="w-full min-h-hd-target px-3 rounded-hd-field border border-hd-border bg-hd-surface text-hd-body-small text-hd-text-primary"
                      />
                    </div>
                  </div>
                )}

                {selectedApp.notes && (
                  <div className="md:col-span-2 p-2.5 rounded-lg bg-hd-warning-background dark:bg-hd-warning-background/40 border border-hd-warning dark:border-hd-warning/50 text-hd-warning dark:text-hd-warning">
                    <p className="font-bold text-hd-caption">Applicant Clinical Note:</p>
                    <p className="text-hd-caption mt-0.5">{selectedApp.notes}</p>
                  </div>
                )}
              </div>

              {/* Uploaded Documents Preview Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-hd-caption font-bold uppercase tracking-wider text-hd-primary dark:text-hd-info">
                    Submitted Verification Documents ({selectedApp.documents.length})
                  </h4>
                  <span className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary">
                    {messages.navigation.inspect}
                  </span>
                </div>

                {selectedApp.documents.length === 0 ? (
                  <div className="p-6 text-center text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary bg-hd-surface-muted dark:bg-hd-surface-muted rounded-xl border border-dashed border-hd-border dark:border-hd-border">
                    <EmptyState>No documents attached for this application.</EmptyState>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {selectedApp.documents.map((doc) => (
                      <button
                        type="button"
                        aria-expanded={activeDocumentPreview?.id === doc.id}
                        key={doc.id}
                        onClick={() => setActiveDocumentPreview(doc)}
                        className="text-start p-3.5 rounded-xl border border-hd-border dark:border-hd-border bg-hd-surface dark:bg-hd-surface-muted hover:border-hd-secondary hover:bg-hd-surface-muted/50 dark:hover:bg-hd-surface transition-all cursor-pointer flex items-start gap-3 group"
                      >
                        <span className="p-2.5 rounded-lg bg-hd-primary/10 dark:bg-hd-primary/40 text-hd-primary dark:text-hd-info group-hover:bg-hd-secondary/20 group-hover:text-hd-secondary dark:group-hover:text-hd-secondary shrink-0">
                          <FileText className="w-5 h-5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="text-hd-caption font-bold text-hd-text-primary dark:text-hd-text-primary block break-words group-hover:text-hd-primary dark:group-hover:text-hd-info">
                            {doc.name}
                          </span>
                          <span className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary block mt-0.5">
                            {formatFileSize(doc.fileSizeBytes)} •{' '}
                            {doc.uploadedAt ? formatDate(doc.uploadedAt) : 'Not provided'}
                          </span>
                          <span className="inline-block mt-1 text-hd-caption font-bold px-1.5 py-0.5 rounded bg-hd-success-background dark:bg-hd-success-background/40 text-hd-success dark:text-hd-success border border-hd-success dark:border-hd-success">
                            Ready for Review
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Embedded Document Lightbox Viewer */}
              {activeDocumentPreview && (
                <div className="p-4 rounded-xl border border-hd-secondary/30 bg-hd-surface-muted/40 dark:bg-hd-surface-muted space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-hd-secondary dark:text-hd-secondary" />
                      <span className="text-hd-caption font-bold text-hd-primary dark:text-hd-info">
                        Viewing: {activeDocumentPreview.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <a
                        href={activeDocumentPreview.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-hd-caption font-semibold text-hd-secondary hover:underline"
                      >
                        Open via Backend Link
                      </a>
                      <button
                        onClick={() => setActiveDocumentPreview(null)}
                        className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary hover:text-hd-text-secondary dark:hover:text-hd-primary-foreground"
                      >
                        Close
                      </button>
                    </div>
                  </div>

                  <div className="relative aspect-video rounded-lg overflow-hidden bg-hd-surface-muted dark:bg-hd-surface-muted border border-hd-border dark:border-hd-border flex items-center justify-center">
                    <img
                      src={activeDocumentPreview.fileUrl}
                      alt={activeDocumentPreview.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-2 right-2 px-2.5 py-1 rounded bg-hd-primary/80 text-hd-primary-foreground text-hd-caption backdrop-blur-sm">
                      Verified Document Archive Preview
                    </div>
                  </div>
                </div>
              )}
            </div>
          </Modal>
        )}

        {/* Reject Modal With Mandatory Reason and Category */}
        <ConfirmDialog
          isOpen={rejectModalOpen}
          onClose={() => setRejectModalOpen(false)}
          onConfirm={handleReject}
          title="Reject Practitioner Credentials"
          description="The practitioner will receive the reason and remain unable to practise on HealthDastaan."
          confirmLabel="Confirm Rejection"
          requireReason
          reasonMinLength={3}
          reasonMaxLength={497 - rejectCategory.length}
          isLoading={isSubmittingDecision}
        >
          <Select
            label="Rejection Category"
            value={rejectCategory}
            onChange={(event) => setRejectCategory(event.target.value as typeof rejectCategory)}
            options={[
              { value: 'invalid_pmdc', label: 'Invalid or unregistered medical license' },
              { value: 'expired_credentials', label: 'Expired medical license or registration' },
              {
                value: 'name_mismatch',
                label: 'Name mismatch between CNIC and medical certificate',
              },
              { value: 'forged_document', label: 'Tampered or fraudulent document' },
              { value: 'other', label: 'Other credential discrepancy' },
            ]}
          />
        </ConfirmDialog>
      </div>
    </AdminLayout>
  );
}
