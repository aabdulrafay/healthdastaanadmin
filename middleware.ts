import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const VALID_ADMIN_ROLES = new Set([
  'admin',
  'super_admin',
  'verification_admin',
  'support_admin',
  'compliance_admin',
  'api_control_admin',
]);

function decodeBase64Url(base64Url: string): string {
  let base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4) {
    base64 += '=';
  }
  return atob(base64);
}

function base64UrlToUint8Array(base64Url: string): Uint8Array<ArrayBuffer> {
  const binary = decodeBase64Url(base64Url);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function verifyHs256Signature(token: string, secret: string): Promise<boolean> {
  const parts = token.split('.');
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2] || !secret) return false;
  try {
    const header = JSON.parse(decodeBase64Url(parts[0])) as { alg?: string };
    if (header.alg !== 'HS256') return false;
    const subtle = globalThis.crypto?.subtle;
    if (!subtle) return false;
    const encoder = new TextEncoder();
    const key = await subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );
    return await subtle.verify(
      'HMAC',
      key,
      base64UrlToUint8Array(parts[2]),
      encoder.encode(`${parts[0]}.${parts[1]}`)
    );
  } catch {
    return false;
  }
}

function applyNoStore(response: NextResponse) {
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  response.headers.set('Pragma', 'no-cache');
  response.headers.set('Expires', '0');
  return response;
}

function redirectToLogin(request: NextRequest) {
  const loginUrl = new URL('/login', request.url);
  const response = NextResponse.redirect(loginUrl);
  response.cookies.delete('hd_admin_token');
  response.cookies.delete('hd_admin_refresh');
  return applyNoStore(response);
}

export async function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  if (pathname.startsWith('/login') && searchParams.get('reason') === 'idle') {
    const response = NextResponse.next();
    response.cookies.delete('hd_admin_token');
    response.cookies.delete('hd_admin_refresh');
    return applyNoStore(response);
  }

  if (
    pathname.startsWith('/login') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/_next') ||
    pathname.includes('.') ||
    pathname === '/favicon.ico'
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get('hd_admin_token')?.value;
  if (!token) {
    return redirectToLogin(request);
  }

  const parts = token.split('.');
  if (parts.length !== 3 || !parts[1] || !parts[2]) {
    return redirectToLogin(request);
  }

  let payload: { exp?: number; roles?: string[]; role?: string; mfaVerified?: boolean } | null =
    null;
  try {
    payload = JSON.parse(decodeBase64Url(parts[1])) as {
      exp?: number;
      roles?: string[];
      role?: string;
    };
  } catch {
    return redirectToLogin(request);
  }

  if (payload.mfaVerified !== true) return redirectToLogin(request);

  if (typeof payload.exp === 'number' && payload.exp < Math.floor(Date.now() / 1000)) {
    return redirectToLogin(request);
  }

  const tokenRoles = [
    ...(Array.isArray(payload.roles) ? payload.roles : []),
    ...(typeof payload.role === 'string' ? [payload.role] : []),
  ].map((r) => String(r).toLowerCase());

  if (!tokenRoles.some((r) => VALID_ADMIN_ROLES.has(r))) {
    return redirectToLogin(request);
  }

  const secret = process.env.JWT_ACCESS_SECRET;
  if (secret) {
    const validSig = await verifyHs256Signature(token, secret);
    if (!validSig) {
      return redirectToLogin(request);
    }
  }

  // Verify live session and unrevoked admin status against Backend /v1/auth/me
  const internal = process.env.INTERNAL_API_BASE_URL;
  const backendBase =
    (internal && !internal.includes('backend:3000') ? internal : null) ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    (process.env.NODE_ENV === 'production'
      ? 'https://api.healthdastaan.com/v1'
      : 'http://127.0.0.1:3000/v1');

  try {
    const normalizedBase = backendBase.replace(/\/+$/, '');
    const v1 = normalizedBase.endsWith('/v1') ? normalizedBase : normalizedBase + '/v1';
    const meRes = await fetch(v1 + '/auth/me', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    if (!meRes.ok) {
      return redirectToLogin(request);
    }

    const me = (await meRes.json()) as { roles?: string[]; role?: string };
    const liveRoles = [
      ...(Array.isArray(me.roles) ? me.roles : []),
      ...(typeof me.role === 'string' ? [me.role] : []),
    ].map((r) => String(r).toLowerCase());

    if (!liveRoles.some((r) => VALID_ADMIN_ROLES.has(r))) {
      return redirectToLogin(request);
    }
  } catch {
    return redirectToLogin(request);
  }

  return applyNoStore(NextResponse.next());
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
