// Zero-Trust: Access and refresh tokens are never stored in localStorage or JS-readable cookies.
// They live exclusively in server-managed HttpOnly, Secure, SameSite=Strict cookies.

let memoryUser: unknown = null;

export const storage = {
  getAccessToken: (): string | null => {
    return null;
  },

  setAccessToken: (_token: string): void => {
    // No-op: managed by HttpOnly BFF cookies
  },

  getRefreshToken: (): string | null => {
    return null;
  },

  setRefreshToken: (_token: string): void => {
    // No-op: managed by HttpOnly BFF cookies
  },

  getUser: <T>(): T | null => {
    return (memoryUser as T) ?? null;
  },

  setUser: (user: unknown): void => {
    memoryUser = user;
  },

  clearAll: (): void => {
    memoryUser = null;
    if (typeof window === 'undefined') return;
    try {
      localStorage.removeItem('hd_admin_access_token');
      localStorage.removeItem('hd_admin_refresh_token');
      localStorage.removeItem('hd_admin_user_data');
    } catch {
      // Ignore storage errors
    }
  },
};
