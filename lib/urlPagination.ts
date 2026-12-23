export function getUrlParam(key: string, fallback: string): string {
  if (typeof window === 'undefined') return fallback;
  const val = new URLSearchParams(window.location.search).get(key);
  return val && val.trim() ? val : fallback;
}

export function getUrlIntParam(key: string, fallback: number): number {
  const raw = getUrlParam(key, '');
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : fallback;
}

export function syncUrlParams(params: Record<string, string | number | undefined | null>) {
  if (typeof window === 'undefined') return;
  const next = new URLSearchParams(window.location.search);
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '' || v === 'all') {
      next.delete(k);
    } else {
      next.set(k, String(v));
    }
  }
  const qs = next.toString();
  const target = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
  window.history.replaceState(null, '', target);
}
