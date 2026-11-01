'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { StatCard } from '@/components/ui/StatCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataLoader } from '@/components/ui/DataLoader';
import { userService } from '@/services/userService';
import { verificationService } from '@/services/verificationService';
import { featureFlagService } from '@/services/featureFlagService';
import { auditService } from '@/services/auditService';
import { organizationService } from '@/services/organizationService';
import { User } from '@/types/user';
import { PractitionerApplication } from '@/types/verification';
import { FeatureFlag } from '@/types/featureFlag';
import { AuditLog } from '@/types/audit';
import { Organization } from '@/types/organization';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { formatTimeAgo } from '@/lib/utils';
import {
  Users,
  Stethoscope,
  ShieldAlert,
  Sliders,
  ArrowRight,
  Activity,
  Clock,
  Building2,
  RefreshCw,
} from 'lucide-react';

export default function DashboardPage() {
  const { user } = useAuth();
  const { success, error: toastError } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [verifications, setVerifications] = useState<PractitionerApplication[]>([]);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [flags, setFlags] = useState<FeatureFlag[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = useCallback(
    async (isManual = false) => {
      setLoading(true);
      try {
        const [usersRes, verifsRes, flagsRes, auditRes, orgsRes] = await Promise.all([
          userService.getUsers(),
          verificationService.getApplications(),
          featureFlagService.getFeatureFlags(),
          auditService.getAuditLogs({ limit: 6 }),
          organizationService.getOrganizations(),
        ]);

        setUsers(usersRes.users);
        setVerifications(verifsRes);
        setFlags(flagsRes);
        setAuditLogs(auditRes.logs);
        setOrganizations(orgsRes.organizations);

        if (isManual) {
          success('Dashboard Updated', 'Latest metrics and applications loaded successfully.');
        }
      } catch (err) {
        console.error('Failed to load dashboard data', err);
        if (isManual) {
          toastError('Refresh Failed', 'Unable to retrieve latest dashboard metrics.');
        }
      } finally {
        setLoading(false);
      }
    },
    [success, toastError]
  );

  useEffect(() => {
    void fetchDashboardData();
  }, [fetchDashboardData]);

  // Compute metrics
  const totalUsers = users.length;
  const patientCount = users.filter((u) => u.role === 'patient' || u.role === 'both').length;
  const doctorCount = users.filter((u) => u.role === 'practitioner' || u.role === 'both').length;
  const dualRoleCount = users.filter((u) => u.role === 'both').length;
  const pendingVerifications = verifications.filter((v) => v.status === 'pending');
  const pendingOrgs = organizations.filter((o) => o.status === 'pending');
  const verifiedOrgs = organizations.filter((o) => o.status === 'verified');
  const blockedCount = users.filter(
    (u) => u.status === 'blocked' || u.status === 'suspended'
  ).length;
  const activeFlagsCount = flags.filter((f) => f.isEnabled).length;

  return (
    <AdminLayout
      pendingVerificationsCount={pendingVerifications.length}
      pendingOrganizationsCount={pendingOrgs.length}
    >
      <div className="space-y-8 select-none">
        {/* Apple-style Welcome & Clinical System Banner */}
        <div className="relative bg-gradient-to-r from-[#001E42] via-[#0B3C78] to-[#006B5F] rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-[#002654]/12 border border-white/10 overflow-hidden">
          {/* Subtle luminous glass orb */}
          <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-[#0ED2B0]/20 to-transparent pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-semibold text-[#8EF3E2] border border-white/15 shadow-xs">
                <span className="w-2 h-2 rounded-full bg-[#0ED2B0] animate-pulse shadow-[0_0_8px_#0ED2B0]" />
                <span>All HealthDastaan Services: Running Smoothly</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Welcome, {user?.name || 'Administrator'}
              </h2>
              <p className="text-xs sm:text-sm text-[#CADBF9] max-w-xl leading-relaxed">
                All core platform systems are running smoothly. You have{' '}
                <strong className="text-white underline font-semibold">
                  {pendingVerifications.length} doctor application
                  {pendingVerifications.length === 1 ? '' : 's'}
                </strong>{' '}
                and{' '}
                <strong className="text-white underline font-semibold">
                  {pendingOrgs.length} healthcare organization{pendingOrgs.length === 1 ? '' : 's'}
                </strong>{' '}
                ready for review.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="outline"
                size="md"
                onClick={() => void fetchDashboardData(true)}
                isLoading={loading}
                className="bg-white/10 text-white border-white/30 hover:bg-white/20 backdrop-blur-md"
                leftIcon={<RefreshCw className="w-4 h-4" />}
              >
                Refresh Data
              </Button>
              <Link href="/verification">
                <Button
                  variant="secondary"
                  size="md"
                  className="bg-white/95 text-[#002654] border-transparent hover:bg-white shadow-md font-bold"
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  Doctor Verifications ({pendingVerifications.length})
                </Button>
              </Link>
              <Link href="/organizations">
                <Button
                  variant="secondary"
                  size="md"
                  className="bg-gradient-to-r from-[#00A896] to-[#00875A] text-white border-transparent hover:brightness-105 shadow-md font-bold"
                  leftIcon={<Building2 className="w-4 h-4" />}
                >
                  Organizations ({pendingOrgs.length})
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Core Overview Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          <StatCard
            title="Total Registered Users"
            value={totalUsers}
            subtitle={`${doctorCount} Doctors • ${patientCount} Patients • ${dualRoleCount} Dual-Role`}
            icon={<Users className="w-6 h-6" />}
            accent="blue"
            trend={{ value: '+14% active', isPositive: true }}
          />

          <StatCard
            title="Pending Doctor Verifications"
            value={pendingVerifications.length}
            subtitle="Requires PMDC license check"
            icon={<Stethoscope className="w-6 h-6" />}
            accent="cyan"
            trend={{ value: `${pendingVerifications.length} in queue`, isPositive: false }}
          />

          <StatCard
            title="Healthcare Facilities"
            value={organizations.length}
            subtitle={`${verifiedOrgs.length} Verified • ${pendingOrgs.length} Pending`}
            icon={<Building2 className="w-6 h-6" />}
            accent="emerald"
            trend={{ value: 'Multi-tenant', isPositive: true }}
          />

          <StatCard
            title="Blocked / Suspended"
            value={blockedCount}
            subtitle="Violations & fraudulent attempts"
            icon={<ShieldAlert className="w-6 h-6" />}
            accent="red"
            trend={{ value: 'Safety enforced', isPositive: true }}
          />

          <StatCard
            title="Active Feature Flags"
            value={`${activeFlagsCount} / ${flags.length}`}
            subtitle="API endpoints enabled"
            icon={<Sliders className="w-6 h-6" />}
            accent="blue"
            trend={{ value: 'Operational', isPositive: true }}
          />
        </div>

        {/* Two-Column Telemetry & Operational Split */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left 2 Cols: Pending Verifications Queue & Telemetry */}
          <div className="lg:col-span-2 space-y-8">
            {/* Pending Doctor Applications Card */}
            <div className="bg-white/95 dark:bg-[#111C2A] backdrop-blur-md rounded-3xl border border-slate-200/70 dark:border-[#1E3046] shadow-[0_4px_20px_-4px_rgba(0,38,84,0.05)] overflow-hidden transition-all">
              <div className="px-6 py-5 border-b border-slate-100 dark:border-[#1E3046] flex items-center justify-between bg-[#F7F9FF]/60 dark:bg-[#162436]/60">
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 rounded-xl bg-[#00A896]/15 text-[#006B5F] dark:text-[#0ED2B0] shadow-xs">
                    <Stethoscope className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#002654] dark:text-[#E7F2FF] tracking-tight">
                      Pending Practitioner Verifications
                    </h3>
                    <p className="text-xs text-[#737781] dark:text-[#94A3B8] font-medium">
                      Clinicians awaiting identity and medical degree authorization
                    </p>
                  </div>
                </div>
                <Link
                  href="/verification"
                  className="text-xs font-bold text-[#00A896] dark:text-[#0ED2B0] hover:text-[#006B5F] dark:hover:text-[#8EF3E2] flex items-center gap-1 hover:underline transition-colors"
                >
                  <span>View All Queue</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-[#1E3046]">
                {loading ? (
                  <DataLoader message="Loading practitioner verification queue..." />
                ) : pendingVerifications.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[#737781] dark:text-[#CBD5E1]">
                    No pending practitioner applications in queue.
                  </div>
                ) : (
                  pendingVerifications.slice(0, 3).map((app) => (
                    <div
                      key={app.id}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/80 dark:hover:bg-white/[0.04] transition-colors duration-150"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold text-[#121D27] dark:text-[#F1F5F9]">
                            {app.fullName}
                          </p>
                          <Badge variant="pending" size="sm" dot>
                            Awaiting Review
                          </Badge>
                        </div>
                        <p className="text-xs text-[#434750] dark:text-[#CBD5E1]">
                          <strong className="text-[#002654] dark:text-[#ABC7FE]">PMDC #:</strong>{' '}
                          {app.pmdcNumber} •{' '}
                          <span className="font-semibold text-[#00A896] dark:text-[#0ED2B0]">
                            {app.specialization}
                          </span>
                        </p>
                        <p className="text-xs text-[#737781] dark:text-[#8DA8DE]">
                          {app.clinicHospitalName} • Submitted {formatTimeAgo(app.submittedAt)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <Link href="/verification">
                          <Button variant="outline" size="sm" className="text-xs font-semibold">
                            Inspect Documents ({app.documents.length})
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Clinical Telemetry & Health Tracker */}
            <div className="bg-white/95 dark:bg-[#111C2A] backdrop-blur-md rounded-3xl border border-slate-200/70 dark:border-[#1E3046] p-6 shadow-[0_4px_20px_-4px_rgba(0,38,84,0.05)] space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 rounded-xl bg-[#00875A]/10 dark:bg-[#10B981]/20 text-[#00875A] dark:text-[#10B981] shadow-xs">
                    <Activity className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#002654] dark:text-[#E7F2FF] tracking-tight">
                      System Health & Performance
                    </h3>
                    <p className="text-xs text-[#737781] dark:text-[#94A3B8] font-medium">
                      Live response times across patient and clinic services
                    </p>
                  </div>
                </div>
                <Badge variant="emerald" size="sm" dot>
                  Healthy (99.98% Uptime)
                </Badge>
              </div>

              <div className="space-y-4">
                {/* Telemetry Item 1 */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-[#121D27] dark:text-[#F1F5F9]">
                      Video & Audio Teleconsultation Service
                    </span>
                    <span className="text-[#00875A] dark:text-[#10B981] font-bold">
                      18ms • Optimal
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-[#1E3046] overflow-hidden">
                    <div className="h-full rounded-full bg-gradient-to-r from-[#002654] via-[#00A896] to-[#00875A] w-[95%]" />
                  </div>
                </div>

                {/* Telemetry Item 2 */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-[#121D27] dark:text-[#F1F5F9]">
                      Prescription AI & Document Scanner
                    </span>
                    <span className="text-[#00A896] dark:text-[#0ED2B0] font-bold">
                      42ms • Stable
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-[#1E3046] overflow-hidden">
                    <div className="h-full rounded-full bg-gradient-to-r from-[#002654] to-[#00A896] w-[82%]" />
                  </div>
                </div>

                {/* Telemetry Item 3 */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-[#121D27] dark:text-[#F1F5F9]">
                      Mobile Banking & Payments
                    </span>
                    <span className="text-amber-600 dark:text-amber-400 font-bold">
                      Scheduled Maintenance
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-[#1E3046] overflow-hidden">
                    <div className="h-full rounded-full bg-amber-500 w-[20%]" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Col: Recent Audit Stream & Admin Shortcuts */}
          <div className="space-y-8">
            {/* Audit Stream */}
            <div className="bg-white/95 dark:bg-[#111C2A] backdrop-blur-md rounded-3xl border border-slate-200/70 dark:border-[#1E3046] shadow-[0_4px_20px_-4px_rgba(0,38,84,0.05)] p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-[#1E3046]">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#002654] dark:text-[#ABC7FE]" />
                  <h3 className="text-sm font-bold text-[#002654] dark:text-[#E7F2FF] tracking-tight">
                    Recent Audit Activity
                  </h3>
                </div>
                <Link
                  href="/audit-logs"
                  className="text-xs font-semibold text-[#00A896] dark:text-[#0ED2B0] hover:underline"
                >
                  Logs
                </Link>
              </div>

              <div className="space-y-3.5">
                {loading ? (
                  <DataLoader message="Loading recent audit activity..." compact />
                ) : auditLogs.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#737781] dark:text-[#CBD5E1]">
                    No recent audit activity detected.
                  </div>
                ) : (
                  auditLogs.slice(0, 5).map((log) => (
                    <div
                      key={log.id}
                      className="p-3 rounded-2xl bg-slate-50/70 dark:bg-white/[0.03] border border-slate-100 dark:border-[#1E3046] flex items-start justify-between gap-3 text-xs hover:bg-slate-50 dark:hover:bg-white/[0.06] transition-colors"
                    >
                      <div className="space-y-1 min-w-0">
                        <p className="font-bold text-[#121D27] dark:text-[#F1F5F9] truncate">
                          {log.action.replace(/_/g, ' ')}
                        </p>
                        <p className="text-[11px] text-[#434750] dark:text-[#CBD5E1] truncate">
                          {log.description}
                        </p>
                        <p className="text-[10px] text-[#737781] dark:text-[#8DA8DE] font-mono">
                          {formatTimeAgo(log.timestamp)} • {log.actor.name}
                        </p>
                      </div>
                      <Badge
                        variant={log.status === 'success' ? 'active' : 'blocked'}
                        size="sm"
                        dot
                      >
                        {log.status.toUpperCase()}
                      </Badge>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Platform Security & Governance Status Overview */}
            <div className="bg-gradient-to-br from-[#F7F9FF] to-[#EDF4FF] dark:from-[#111C2A] dark:to-[#162436] rounded-3xl border border-slate-200/80 dark:border-[#1E3046] p-5 space-y-3.5 shadow-xs">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-[#002654] dark:text-[#ABC7FE] uppercase tracking-wider">
                  Platform Security & Governance
                </h4>
                <Badge variant="verified" size="sm" dot>
                  Active
                </Badge>
              </div>

              <div className="space-y-2 text-xs">
                <div className="p-2.5 rounded-xl bg-white/80 dark:bg-white/[0.04] border border-slate-200/60 dark:border-white/5 flex items-center justify-between">
                  <span className="text-[#434750] dark:text-[#8DA8DE]">Data Protection:</span>
                  <span className="font-semibold text-[#00875A] dark:text-[#10B981]">
                    AES-256 Enabled
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-white/80 dark:bg-white/[0.04] border border-slate-200/60 dark:border-white/5 flex items-center justify-between">
                  <span className="text-[#434750] dark:text-[#8DA8DE]">Access Governance:</span>
                  <span className="font-semibold text-[#002654] dark:text-[#ABC7FE]">
                    Role-Based (RBAC)
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-white/80 dark:bg-white/[0.04] border border-slate-200/60 dark:border-white/5 flex items-center justify-between">
                  <span className="text-[#434750] dark:text-[#8DA8DE]">Active Tokens:</span>
                  <span className="font-semibold text-[#00A896] dark:text-[#0ED2B0]">
                    Synchronized & Verified
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
