import { AuditAction, AuditActor, AuditLog, AuditFilterParams } from '@/types/audit';
import { apiClient } from './apiClient';

interface RawBackendAuditLog {
  id: string;
  createdAt?: string;
  timestamp?: string;
  actionCode?: string;
  action?: string;
  description?: string;
  reason?: string;
  actorUserId?: string;
  actorName?: string | null;
  actorEmail?: string | null;
  actorUser?: {
    id?: string;
    email?: string | null;
    role?: string;
    fullName?: string | null;
    adminProfile?: { fullName?: string | null } | null;
  } | null;
  actor?: AuditActor;
  resourceType?: string;
  targetResource?: string;
  resourceId?: string;
  targetId?: string;
  severity?: 'info' | 'warning' | 'critical';
  status?: 'success' | 'failure' | 'warning';
  ipAddress?: string;
  userAgent?: string;
}

interface BackendAuditResponse {
  items?: RawBackendAuditLog[];
  logs?: AuditLog[];
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  total?: number;
}

function normalizeAuditLog(raw: RawBackendAuditLog): AuditLog {
  const action: AuditAction =
    (raw.actionCode as AuditAction) || (raw.action as AuditAction) || 'ADMIN_CREATED';

  const resolvedActorName =
    raw.actor?.name ||
    raw.actorName ||
    raw.actorUser?.adminProfile?.fullName ||
    raw.actorUser?.fullName ||
    (raw.actorUser?.role === 'admin' || !raw.actorUser ? 'Name not set' : 'User');

  const actor: AuditActor = raw.actor || {
    id: raw.actorUserId || raw.actorUser?.id || 'system',
    name: resolvedActorName,
    email: raw.actorEmail || raw.actorUser?.email || '',
    role: raw.actorUser?.role || 'admin',
    ipAddress: raw.ipAddress || '',
    userAgent: raw.userAgent,
  };

  return {
    id: raw.id,
    timestamp: raw.createdAt || raw.timestamp || new Date().toISOString(),
    action,
    description:
      raw.description ||
      raw.reason ||
      `${raw.actionCode || 'Action'} executed on ${raw.resourceType || 'resource'}`,
    actor,
    targetResource: raw.resourceType || raw.targetResource || 'system',
    targetId: raw.resourceId || raw.targetId,
    severity: raw.severity || 'info',
    status: raw.status || 'success',
  };
}

export const auditService = {
  async getAuditLogs(
    params: AuditFilterParams & { limit?: number; page?: number } = {}
  ): Promise<{ logs: AuditLog[]; total: number; totalPages: number }> {
    const query = new URLSearchParams();
    if (params.action && params.action !== 'all') query.set('actionCode', params.action);
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (params.actorSearch && uuidRegex.test(params.actorSearch.trim())) {
      query.set('actorUserId', params.actorSearch.trim());
    }

    const res = await apiClient<BackendAuditResponse>(`/admin/audit-logs?${query.toString()}`);

    const limit = params.limit ?? 20;
    if (res && Array.isArray(res.items)) {
      let logs = res.items.map(normalizeAuditLog);
      if (params.actorSearch && !uuidRegex.test(params.actorSearch.trim())) {
        const q = params.actorSearch.trim().toLowerCase();
        logs = logs.filter(
          (l) =>
            l.actor.name.toLowerCase().includes(q) ||
            l.actor.email.toLowerCase().includes(q) ||
            l.description.toLowerCase().includes(q)
        );
      }
      const total = res.meta?.total ?? logs.length;
      return {
        logs,
        total,
        totalPages: res.meta?.totalPages ?? (total === 0 ? 0 : Math.ceil(total / limit)),
      };
    }

    if (res && Array.isArray(res.logs)) {
      const total = res.total ?? res.logs.length;
      return {
        logs: res.logs,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / limit),
      };
    }

    throw new Error('The service returned an unexpected response.');
  },

  /**
   * @deprecated Server-side audit logging is authoritative. Client-side state changes are automatically audited by backend services.
   */
  async logAction(newLog: Omit<AuditLog, 'id' | 'timestamp'>): Promise<AuditLog> {
    return {
      ...newLog,
      id: `aud_${Date.now()}`,
      timestamp: new Date().toISOString(),
    };
  },
};
