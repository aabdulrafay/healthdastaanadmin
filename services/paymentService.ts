import { apiClient } from './apiClient';

export type AdminPaymentMethod = 'online_test' | 'pay_at_clinic';
export type AdminPaymentStatus =
  'pending' | 'paid' | 'failed' | 'cancelled' | 'refund_pending' | 'refunded';

export interface AdminPaymentSummary {
  id: string;
  appointmentId: string;
  amountMinor: number;
  currency: string;
  method: AdminPaymentMethod;
  status: AdminPaymentStatus;
  checkoutReference: string | null;
  paidAt: string | null;
}

export interface AdminPaymentListResponse {
  items: AdminPaymentSummary[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const paymentService = {
  async getPayments(page = 1, limit = 50, background = false): Promise<AdminPaymentListResponse> {
    const query = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    const res = await apiClient<{
      data?: AdminPaymentSummary[];
      items?: AdminPaymentSummary[];
      meta?: { page: number; limit: number; total: number; totalPages: number };
    }>(`/admin/payments?${query.toString()}`, {
      method: 'GET',
      background,
    });

    const items = Array.isArray(res?.data) ? res.data : Array.isArray(res?.items) ? res.items : [];
    const meta = res?.meta ?? {
      page,
      limit,
      total: items.length,
      totalPages: items.length > 0 ? 1 : 0,
    };
    return { items, meta };
  },
};
