const ACCESS_TOKEN_KEY = 'hd_admin_access_token';
const REFRESH_TOKEN_KEY = 'hd_admin_refresh_token';
const USER_KEY = 'hd_admin_user_data';

function isSecureContext(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.protocol === 'https:' || process.env.NODE_ENV === 'production';
}

function getSecureCookieFlag(): string {
  return isSecureContext() ? '; Secure' : '';
}

// In-memory fallback if localStorage is blocked by browser sandbox
let memoryAccessToken: string | null = null;
let memoryRefreshToken: string | null = null;
let memoryUser: unknown = null;

export const storage = {
  getAccessToken: (): string | null => {
    if (typeof window === 'undefined') return memoryAccessToken;
    try {
      return localStorage.getItem(ACCESS_TOKEN_KEY) ?? memoryAccessToken;
    } catch {
      return memoryAccessToken;
    }
  },

  setAccessToken: (token: string): void => {
    memoryAccessToken = token;
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(ACCESS_TOKEN_KEY, token);
    } catch {
      // Memory fallback active
    }
    // Set document cookie with SameSite=Strict and conditional Secure
    const secureFlag = getSecureCookieFlag();
    document.cookie = `hd_admin_token=${encodeURIComponent(token)}; path=/; max-age=86400; SameSite=Strict${secureFlag}`;
  },

  getRefreshToken: (): string | null => {
    if (typeof window === 'undefined') return memoryRefreshToken;
    try {
      return localStorage.getItem(REFRESH_TOKEN_KEY) ?? memoryRefreshToken;
    } catch {
      return memoryRefreshToken;
    }
  },

  setRefreshToken: (token: string): void => {
    memoryRefreshToken = token;
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(REFRESH_TOKEN_KEY, token);
    } catch {
      // Memory fallback active
    }
    const secureFlag = getSecureCookieFlag();
    document.cookie = `hd_admin_refresh=${encodeURIComponent(token)}; path=/; max-age=604800; SameSite=Strict${secureFlag}`;
  },

  getUser: <T>(): T | null => {
    if (typeof window === 'undefined') return (memoryUser as T) ?? null;
    try {
      const data = localStorage.getItem(USER_KEY);
      if (!data) return (memoryUser as T) ?? null;
      return JSON.parse(data) as T;
    } catch {
      return (memoryUser as T) ?? null;
    }
  },

  setUser: (user: unknown): void => {
    memoryUser = user;
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch {
      // Memory fallback active
    }
  },

  clearAll: (): void => {
    memoryAccessToken = null;
    memoryRefreshToken = null;
    memoryUser = null;
    if (typeof window === 'undefined') return;
    try {
      localStorage.removeItem(ACCESS_TOKEN_KEY);
      localStorage.removeItem(REFRESH_TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } catch {
      // Handled
    }
    const secureFlag = getSecureCookieFlag();
    document.cookie = `hd_admin_token=; path=/; max-age=0; SameSite=Strict${secureFlag}`;
    document.cookie = `hd_admin_refresh=; path=/; max-age=0; SameSite=Strict${secureFlag}`;
  },
};
