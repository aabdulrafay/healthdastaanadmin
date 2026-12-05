import { NextRequest, NextResponse } from 'next/server';
import { matchAdminProxyRoute, VALID_ADMIN_ROLES } from '@/lib/bff-allowlist';

const ACCESS_COOKIE = 'hd_admin_token';
const REFRESH_COOKIE = 'hd_admin_refresh';

function getBackendBaseUrl(): string {
  const internal = process.env.INTERNAL_API_BASE_URL;
  const raw =
    (internal && !internal.includes('backend:3000') ? internal : null) ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    (process.env.NODE_ENV === 'production'
      ? 'https://api.healthdastaan.com/v1'
      : 'http://127.0.0.1:3000/v1');

  const trimmed = raw.replace(/\/+$/, '');
  return trimmed.endsWith('/v1') ? trimmed : `${trimmed}/v1`;
}

function setAdminCookies(res: NextResponse, accessToken: string, refreshToken?: string): void {
  res.cookies.set(ACCESS_COOKIE, accessToken, {
    httpOnly: true,
    secure: true,
    sameSite: 'strict',
    path: '/',
    maxAge: 60 * 15,
  });
  if (refreshToken) {
    res.cookies.set(REFRESH_COOKIE, refreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
  }
}

function clearAdminCookies(res: NextResponse): void {
  const expired = {
    httpOnly: true,
    secure: true,
    sameSite: 'strict' as const,
    path: '/',
    maxAge: 0,
  };
  res.cookies.set(ACCESS_COOKIE, '', expired);
  res.cookies.set(REFRESH_COOKIE, '', expired);
}

function applyNoStore(res: NextResponse): NextResponse {
  res.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.headers.set('Pragma', 'no-cache');
  res.headers.set('Expires', '0');
  return res;
}

function verifyCsrf(req: NextRequest): NextResponse | null {
  const method = req.method.toUpperCase();
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) return null;

  const secFetchSite = req.headers.get('sec-fetch-site');
  if (secFetchSite && secFetchSite === 'cross-site') {
    return applyNoStore(
      NextResponse.json(
        { statusCode: 403, errorCode: 'CSRF_FORBIDDEN', message: 'Cross-origin request rejected.' },
        { status: 403 }
      )
    );
  }

  const origin = req.headers.get('origin');
  if (origin) {
    try {
      const originUrl = new URL(origin);
      if (originUrl.origin !== req.nextUrl.origin) {
        return applyNoStore(
          NextResponse.json(
            {
              statusCode: 403,
              errorCode: 'CSRF_FORBIDDEN',
              message: 'Untrusted origin request rejected.',
            },
            { status: 403 }
          )
        );
      }
    } catch {
      return applyNoStore(
        NextResponse.json(
          { statusCode: 400, errorCode: 'BAD_REQUEST', message: 'Malformed Origin header.' },
          { status: 400 }
        )
      );
    }
  }
  return null;
}

async function rotateWithBackend(
  refreshToken: string
): Promise<{ accessToken: string; refreshToken: string } | null> {
  const baseUrl = getBackendBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ refreshToken }),
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { accessToken?: string; refreshToken?: string };
    if (!data.accessToken || !data.refreshToken) return null;
    return { accessToken: data.accessToken, refreshToken: data.refreshToken };
  } catch {
    return null;
  }
}

async function handleProxy(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const csrfError = verifyCsrf(req);
  if (csrfError) return csrfError;

  const { path } = await context.params;
  const match = matchAdminProxyRoute(path || [], req.method);

  if (!match.allowed) {
    return applyNoStore(
      NextResponse.json(
        {
          statusCode: 403,
          errorCode: 'PROXY_ROUTE_NOT_ALLOWED',
          message: 'Requested route or HTTP method is not allowlisted.',
        },
        { status: 403 }
      )
    );
  }

  const baseUrl = getBackendBaseUrl();
  const targetUrl = `${baseUrl}${match.subPath}${req.nextUrl.search}`;

  // Special BFF Auth Handling: Login
  if (match.subPath === '/auth/login' && req.method.toUpperCase() === 'POST') {
    const bodyText = await req.text().catch(() => '');
    try {
      const backendRes = await fetch(targetUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: bodyText,
        cache: 'no-store',
      });
      const data = (await backendRes.json().catch(() => null)) as Record<string, unknown> | null;
      if (!backendRes.ok || !data) {
        const errRes = NextResponse.json(
          data ?? { statusCode: backendRes.status, message: 'Authentication failed.' },
          { status: backendRes.status }
        );
        clearAdminCookies(errRes);
        return applyNoStore(errRes);
      }

      const user = data.user as { roles?: string[]; role?: string } | undefined;
      const roles = [
        ...(Array.isArray(user?.roles) ? user.roles : []),
        ...(typeof user?.role === 'string' ? [user.role] : []),
      ].map((r) => String(r).toLowerCase());

      if (!roles.some((r) => VALID_ADMIN_ROLES.has(r))) {
        const forbiddenRes = NextResponse.json(
          {
            statusCode: 403,
            errorCode: 'ADMIN_ROLE_REQUIRED',
            message: 'Access denied. Only authorized administrative accounts may sign in.',
          },
          { status: 403 }
        );
        clearAdminCookies(forbiddenRes);
        return applyNoStore(forbiddenRes);
      }

      const accessToken = typeof data.accessToken === 'string' ? data.accessToken : '';
      const refreshToken = typeof data.refreshToken === 'string' ? data.refreshToken : '';
      if (!accessToken) {
        return applyNoStore(
          NextResponse.json(
            { statusCode: 502, message: 'Missing access token from backend.' },
            { status: 502 }
          )
        );
      }

      // Never return tokens to browser JavaScript
      const res = NextResponse.json({ user: data.user }, { status: 200 });
      setAdminCookies(res, accessToken, refreshToken || undefined);
      return applyNoStore(res);
    } catch {
      return applyNoStore(
        NextResponse.json(
          { statusCode: 502, message: 'Unable to reach authentication service.' },
          { status: 502 }
        )
      );
    }
  }

  // Special BFF Auth Handling: Refresh
  if (match.subPath === '/auth/refresh' && req.method.toUpperCase() === 'POST') {
    const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;
    if (!refreshToken) {
      const res = NextResponse.json(
        { statusCode: 401, message: 'Session expired.' },
        { status: 401 }
      );
      clearAdminCookies(res);
      return applyNoStore(res);
    }
    const rotated = await rotateWithBackend(refreshToken);
    if (!rotated) {
      const res = NextResponse.json(
        { statusCode: 401, message: 'Session expired.' },
        { status: 401 }
      );
      clearAdminCookies(res);
      return applyNoStore(res);
    }
    const res = NextResponse.json({ ok: true }, { status: 200 });
    setAdminCookies(res, rotated.accessToken, rotated.refreshToken);
    return applyNoStore(res);
  }

  // Special BFF Auth Handling: Logout
  if (match.subPath === '/auth/logout' && req.method.toUpperCase() === 'POST') {
    const accessToken = req.cookies.get(ACCESS_COOKIE)?.value;
    const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;
    if (accessToken && refreshToken) {
      await fetch(targetUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ refreshToken }),
        cache: 'no-store',
      }).catch(() => {});
    }
    const res = NextResponse.json({ message: 'Logged out successfully.' }, { status: 200 });
    clearAdminCookies(res);
    return applyNoStore(res);
  }

  // Authenticated Proxy Routes
  let accessToken = req.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;
  let rotated: { accessToken: string; refreshToken: string } | null = null;

  if (match.requiresAuth && !accessToken && refreshToken) {
    rotated = await rotateWithBackend(refreshToken);
    accessToken = rotated?.accessToken;
  }

  if (match.requiresAuth && !accessToken) {
    return applyNoStore(
      NextResponse.json({ statusCode: 401, message: 'Authentication required.' }, { status: 401 })
    );
  }

  const hasBody = !['GET', 'HEAD'].includes(req.method.toUpperCase());
  const rawBody = hasBody ? await req.text().catch(() => undefined) : undefined;

  const buildHeaders = (token?: string): Record<string, string> => {
    const h: Record<string, string> = {
      Accept: req.headers.get('accept') || 'application/json',
    };
    if (hasBody && rawBody) {
      h['Content-Type'] = req.headers.get('content-type') || 'application/json';
    }
    if (match.requiresAuth && token) {
      h['Authorization'] = `Bearer ${token}`;
    }
    return h;
  };

  try {
    let backendRes = await fetch(targetUrl, {
      method: req.method,
      headers: buildHeaders(accessToken),
      body: hasBody && rawBody ? rawBody : undefined,
      cache: 'no-store',
    });

    if (match.requiresAuth && backendRes.status === 401 && refreshToken && !rotated) {
      rotated = await rotateWithBackend(refreshToken);
      if (rotated) {
        backendRes = await fetch(targetUrl, {
          method: req.method,
          headers: buildHeaders(rotated.accessToken),
          body: hasBody && rawBody ? rawBody : undefined,
          cache: 'no-store',
        });
      }
    }

    const contentType = backendRes.headers.get('content-type') || 'application/json';
    const buffer = await backendRes.arrayBuffer();

    const response = new NextResponse(buffer, {
      status: backendRes.status,
      headers: {
        'Content-Type': contentType,
        ...(backendRes.headers.get('content-disposition')
          ? { 'Content-Disposition': backendRes.headers.get('content-disposition')! }
          : {}),
      },
    });

    if (rotated) {
      setAdminCookies(response, rotated.accessToken, rotated.refreshToken);
    } else if (match.requiresAuth && backendRes.status === 401) {
      clearAdminCookies(response);
    }

    return applyNoStore(response);
  } catch {
    return applyNoStore(
      NextResponse.json(
        { statusCode: 502, message: 'Unable to reach backend service.' },
        { status: 502 }
      )
    );
  }
}

export const GET = handleProxy;
export const POST = handleProxy;
export const PUT = handleProxy;
export const PATCH = handleProxy;
export const DELETE = handleProxy;
