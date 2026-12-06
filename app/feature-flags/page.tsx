'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { EmptyState, ErrorState, PageHeader } from '@/components/ui/States';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Switch';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Modal } from '@/components/ui/Modal';
import { SearchInput } from '@/components/ui/SearchInput';
import { DataLoader } from '@/components/ui/DataLoader';
import { useToast } from '@/hooks/useToast';
import { useAuth } from '@/hooks/useAuth';
import { featureFlagService } from '@/services/featureFlagService';
import { FeatureFlag } from '@/types/featureFlag';
import { formatDate, formatTimeAgo } from '@/lib/utils';
import { AlertTriangle, History, Terminal, RefreshCw } from 'lucide-react';

export default function FeatureFlagsPage() {
  const { user: currentAdmin } = useAuth();
  const { success, error: toastError, warning } = useToast();

  const [flags, setFlags] = useState<FeatureFlag[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Toggle Confirm Dialog
  const [toggleDialog, setToggleDialog] = useState<{
    isOpen: boolean;
    flag: FeatureFlag | null;
    targetState: boolean;
  }>({
    isOpen: false,
    flag: null,
    targetState: false,
  });
  const [isToggling, setIsToggling] = useState(false);

  // Inspection Modal
  const [inspectFlag, setInspectFlag] = useState<FeatureFlag | null>(null);

  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchFlags = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    try {
      const data = await featureFlagService.getFeatureFlags();
      setFlags(data);
    } catch {
      setLoadFailed(true);
      toastError('Error', 'Failed to retrieve feature flags from server');
    } finally {
      setLoading(false);
    }
  }, [toastError]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const data = await featureFlagService.getFeatureFlags();
      setFlags(data);
      success('Settings Refreshed', 'Feature flags and controls have been updated.');
    } catch {
      toastError('Refresh Failed', 'Unable to refresh feature settings.');
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchFlags();
  }, [fetchFlags]);

  const handleToggleRequest = (flag: FeatureFlag, targetState: boolean) => {
    if (!targetState) {
      // Disabling requires confirmation and reason
      setToggleDialog({
        isOpen: true,
        flag,
        targetState: false,
      });
    } else {
      // Enabling can be executed directly or with light confirm
      executeToggle(flag, true, 'Enabled via administrative console.');
    }
  };

  const executeToggle = async (flag: FeatureFlag, targetState: boolean, reason: string) => {
    setIsToggling(true);
    try {
      const updated = await featureFlagService.toggleFeatureFlag({
        flagKey: flag.key,
        isEnabled: targetState,
        reason,
        adminId: currentAdmin?.id || 'adm_admin',
        adminName: currentAdmin?.name || 'Admin',
      });

      setFlags((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));

      if (targetState) {
        success('Feature Flag Enabled', `${flag.name} is now active across all API gateways.`);
      } else {
        warning(
          'API Endpoint Disabled',
          `${flag.name} has been taken offline. Reason: "${reason}"`
        );
      }

      setToggleDialog({ isOpen: false, flag: null, targetState: false });
    } catch {
      toastError('Error', 'Failed to update feature flag state');
    } finally {
      setIsToggling(false);
    }
  };

  const filteredFlags = flags.filter((flag) => {
    const matchesSearch =
      !searchQuery ||
      flag.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      flag.key.toLowerCase().includes(searchQuery.toLowerCase()) ||
      flag.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      flag.affectedApis.some((api) => api.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesCategory = selectedCategory === 'all' || flag.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const activeCount = flags.filter((f) => f.isEnabled).length;
  const disabledCount = flags.filter((f) => !f.isEnabled).length;

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <PageHeader title="Feature Settings & Service Controls" />
            <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary mt-0.5">
              Manage system features, emergency maintenance switches, and service rollouts
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-hd-caption font-semibold px-3 py-1.5 rounded-lg bg-hd-success-background dark:bg-hd-success-background/40 text-hd-success dark:text-hd-success border border-hd-success dark:border-hd-success">
              Active: <strong>{activeCount}</strong>
            </span>
            {disabledCount > 0 && (
              <span className="text-hd-caption font-semibold px-3 py-1.5 rounded-lg bg-hd-warning-background dark:bg-hd-warning-background/40 text-hd-warning dark:text-hd-warning border border-hd-warning dark:border-hd-warning">
                Disabled / Maintenance: <strong>{disabledCount}</strong>
              </span>
            )}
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

        {/* Search & Filter Bar */}
        <div className="bg-hd-surface dark:bg-hd-surface p-4 rounded-2xl border border-hd-border/80 dark:border-hd-border shadow-hd-floating flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <SearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search flag by name, key, or affected API endpoint..."
            className="sm:w-96"
          />

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {['all', 'telehealth', 'ai_diagnostics', 'billing', 'auth', 'infrastructure'].map(
              (cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-hd-caption font-semibold capitalize whitespace-nowrap transition-all ${
                    selectedCategory === cat
                      ? 'bg-hd-primary dark:bg-hd-info-background text-hd-primary-foreground shadow-sm'
                      : 'bg-hd-surface-muted dark:bg-hd-surface-muted text-hd-text-secondary dark:text-hd-info hover:bg-hd-surface-muted dark:hover:bg-hd-border'
                  }`}
                >
                  {cat === 'all' ? 'All Services' : cat.replace('_', ' ')}
                </button>
              )
            )}
          </div>
        </div>

        {/* Feature Flags Cards List */}
        <div className="grid grid-cols-1 gap-4">
          {loadFailed ? (
            <ErrorState onRetry={() => void fetchFlags()}>
              This list could not be loaded.
            </ErrorState>
          ) : loading ? (
            <div className="bg-hd-surface dark:bg-hd-surface rounded-2xl border border-hd-border dark:border-hd-border">
              <DataLoader message="Loading feature flags and API controls..." />
            </div>
          ) : filteredFlags.length === 0 ? (
            <div className="py-16 text-center text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary bg-hd-surface dark:bg-hd-surface rounded-2xl border border-hd-border dark:border-hd-border">
              <EmptyState>No feature flags matching the query.</EmptyState>
            </div>
          ) : (
            filteredFlags.map((flag) => {
              const isEnabled = flag.isEnabled;

              return (
                <div
                  key={flag.id}
                  className={`relative bg-hd-surface dark:bg-hd-surface rounded-2xl p-6 border transition-all duration-200 ${
                    isEnabled
                      ? 'border-hd-border/90 dark:border-hd-border shadow-hd-floating'
                      : 'border-hd-warning/80 dark:border-hd-warning/40 bg-hd-warning-background/20 dark:bg-hd-warning-background/20 shadow-sm'
                  }`}
                >
                  {/* Left-hand vertical accent bar */}
                  <div
                    className={`absolute left-0 top-0 bottom-0 w-1.5 rounded-l-2xl ${
                      isEnabled ? 'bg-hd-secondary' : 'bg-hd-warning'
                    }`}
                  />

                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pl-2">
                    {/* Flag Details */}
                    <div className="space-y-3 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="text-hd-body font-bold text-hd-primary dark:text-hd-text-primary">
                          {flag.name}
                        </h3>

                        <code className="text-hd-caption font-mono font-semibold px-2.5 py-0.5 rounded-md bg-hd-background dark:bg-hd-surface-muted border border-hd-border dark:border-hd-border text-hd-info dark:text-hd-info">
                          {flag.key}
                        </code>

                        <Badge
                          variant={
                            flag.criticality === 'critical'
                              ? 'red'
                              : flag.criticality === 'high'
                                ? 'amber'
                                : 'blue'
                          }
                          size="sm"
                        >
                          {flag.criticality.toUpperCase()} SLA
                        </Badge>

                        <span className="text-hd-caption font-semibold text-hd-text-secondary dark:text-hd-text-secondary uppercase tracking-wider">
                          {flag.category.replace('_', ' ')}
                        </span>
                      </div>

                      <p className="text-hd-caption sm:text-hd-body-small text-hd-text-secondary dark:text-hd-text-secondary leading-relaxed">
                        {flag.description}
                      </p>

                      {/* Affected API Endpoints */}
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-hd-caption font-bold text-hd-text-secondary dark:text-hd-text-secondary uppercase tracking-wider">
                          <Terminal className="w-3 h-3 text-hd-secondary dark:text-hd-secondary" />
                          <span>Affected API Endpoints:</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {flag.affectedApis.map((api, idx) => (
                            <span
                              key={idx}
                              className="text-hd-caption font-mono px-2 py-0.5 rounded bg-hd-surface-muted dark:bg-hd-surface-muted text-hd-text-secondary dark:text-hd-text-secondary border border-hd-border dark:border-hd-border"
                            >
                              {api}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* If Disabled: Reason & Who Disabled It */}
                      {!isEnabled && (
                        <div className="p-3 rounded-xl bg-hd-warning-background dark:bg-hd-warning-background/40 border border-hd-warning dark:border-hd-warning/50 text-hd-caption text-hd-warning dark:text-hd-warning space-y-1">
                          <div className="flex items-center gap-1.5 font-bold text-hd-warning dark:text-hd-warning">
                            <AlertTriangle className="w-4 h-4 text-hd-warning dark:text-hd-warning" />
                            <span>Disabled Reason / Operational Hold:</span>
                          </div>
                          <p className="text-hd-warning dark:text-hd-warning font-medium">
                            {flag.disabledReason || 'Scheduled Maintenance'}
                          </p>
                          <p className="text-hd-caption text-hd-warning dark:text-hd-warning">
                            Toggled by{' '}
                            <strong className="font-semibold">{flag.lastToggledBy.name}</strong> (
                            {flag.lastToggledBy.role.replace('_', ' ')}) •{' '}
                            {formatTimeAgo(flag.lastToggledAt)} ({formatDate(flag.lastToggledAt)})
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Right: Switch Control & Inspection Trigger */}
                    <div className="flex lg:flex-col items-center lg:items-end justify-between gap-4 shrink-0 pt-4 lg:pt-0 border-t lg:border-t-0 border-hd-border dark:border-hd-border">
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="text-hd-caption font-bold text-hd-text-primary dark:text-hd-text-primary">
                            {isEnabled ? 'Live / Enabled' : 'Offline / Disabled'}
                          </p>
                          <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary">
                            {isEnabled ? 'Serving requests' : 'Returning 503'}
                          </p>
                        </div>

                        <Switch
                          checked={isEnabled}
                          onChange={(target) => handleToggleRequest(flag, target)}
                          aria-label={`Toggle ${flag.name}`}
                        />
                      </div>

                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-hd-caption text-hd-secondary dark:text-hd-secondary hover:bg-hd-surface-muted dark:hover:bg-hd-surface/10"
                        onClick={() => setInspectFlag(flag)}
                        leftIcon={<History className="w-3.5 h-3.5" />}
                      >
                        Inspect Flag Metadata
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Dangerous Action Confirm Dialog (for Disabling) */}
        {toggleDialog.flag && (
          <ConfirmDialog
            isOpen={toggleDialog.isOpen}
            onClose={() => setToggleDialog({ isOpen: false, flag: null, targetState: false })}
            onConfirm={(reason) =>
              executeToggle(toggleDialog.flag!, toggleDialog.targetState, reason)
            }
            isLoading={isToggling}
            type="danger"
            title={`Disable API Flag: ${toggleDialog.flag.name}`}
            description={`Disabling this feature flag will immediately stop traffic on ${toggleDialog.flag.affectedApis.join(
              ', '
            )}. Any patient or practitioner calls to these endpoints will be blocked.`}
            confirmLabel="Confirm & Disable Flag"
            requireReason={true}
            reasonPlaceholder="Mandatory reason for disabling (e.g. Upstream provider maintenance, memory leak detected, security patch)..."
          />
        )}

        {/* Inspection Modal */}
        {inspectFlag && (
          <Modal
            isOpen={!!inspectFlag}
            onClose={() => setInspectFlag(null)}
            title="Feature Flag Architecture Context"
            subtitle={inspectFlag.name}
            maxWidth="lg"
            footer={
              <Button variant="outline" size="sm" onClick={() => setInspectFlag(null)}>
                Close
              </Button>
            }
          >
            <div className="space-y-4 text-hd-caption">
              <div className="p-3 rounded-lg bg-hd-surface-muted dark:bg-hd-surface-muted border border-hd-border dark:border-hd-border space-y-1">
                <span className="text-hd-text-secondary dark:text-hd-text-secondary block">
                  Internal Registry Key
                </span>
                <span className="font-mono font-bold text-hd-primary dark:text-hd-info text-hd-body-small">
                  {inspectFlag.key}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-hd-surface-muted dark:bg-hd-surface-muted border border-hd-border dark:border-hd-border">
                  <span className="text-hd-text-secondary dark:text-hd-text-secondary block">
                    Rollout Allocation
                  </span>
                  <span className="font-bold text-hd-success dark:text-hd-success text-hd-body-small">
                    {inspectFlag.rolloutPercentage}% of user pool
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-hd-surface-muted dark:bg-hd-surface-muted border border-hd-border dark:border-hd-border">
                  <span className="text-hd-text-secondary dark:text-hd-text-secondary block">
                    Environment Tier
                  </span>
                  <span className="font-bold text-hd-primary dark:text-hd-info text-hd-body-small uppercase">
                    {inspectFlag.environment}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-hd-surface-muted dark:bg-hd-surface-muted border border-hd-border dark:border-hd-border space-y-2">
                <span className="text-hd-text-secondary dark:text-hd-text-secondary block font-semibold">
                  Audit Provenance
                </span>
                <p className="text-hd-text-primary dark:text-hd-text-primary">
                  Last modified on <strong>{formatDate(inspectFlag.lastToggledAt)}</strong>
                </p>
                <p className="text-hd-text-secondary dark:text-hd-text-secondary">
                  Modifier:{' '}
                  <strong>
                    {inspectFlag.lastToggledBy.name} ({inspectFlag.lastToggledBy.email})
                  </strong>
                </p>
              </div>
            </div>
          </Modal>
        )}
      </div>
    </AdminLayout>
  );
}
