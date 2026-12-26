import { NextRequest, NextResponse } from 'next/server';
import { matchAdminProxyRoute, VALID_ADMIN_ROLES } from '@/lib/bff-allowlist';

const ACCESS_COOKIE = 'hd_admin_token';
const REFRESH_COOKIE = 'hd_admin_refresh';
const MFA_COOKIE = 'hd_admin_mfa';
const MFA_PATH = '/api/proxy';
function isSecureCookie(req: NextRequest): boolean {
  if (process.env.NODE_ENV === 'production') return true;
  const forwardedProto = req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
  if (forwardedProto) return forwardedProto === 'https';
  return req.nextUrl.protocol === 'https:';
}

function setMfaCookie(response: NextResponse, token: string, secure: boolean) {
  response.cookies.set(MFA_COOKIE, token, {
    httpOnly: true,
    secure,
    sameSite: 'strict',
    path: MFA_PATH,
    maxAge: token ? 300 : 0,
  });
}

function safeError(response: Response, body: Record<string, unknown> | null, requestId?: string) {
  const retryAfter = response.headers.get('retry-after');
  const seconds =
    typeof body?.retryAfterSeconds === 'number' ? body.retryAfterSeconds : Number(retryAfter);
  const resolvedRequestId =
    (typeof body?.requestId === 'string' && body.requestId) ||
    response.headers.get('x-request-id') ||
    requestId;
  const field = typeof body?.field === 'string' ? body.field : undefined;
  const feature = typeof body?.feature === 'string' ? body.feature : undefined;
  const missingFields = Array.isArray(body?.missingFields)
    ? body.missingFields.filter((v): v is string => typeof v === 'string')
    : undefined;
  const errors = Array.isArray(body?.errors)
    ? body.errors
        .filter(
          (item): item is { field?: unknown; errorCode?: unknown } =>
            typeof item === 'object' && item !== null
        )
        .map((item) => ({
          field: typeof item.field === 'string' ? item.field : '',
          errorCode: typeof item.errorCode === 'string' ? item.errorCode : 'BAD_REQUEST',
        }))
        .filter((item) => item.field.length > 0)
    : undefined;
  const statusCode = response.ok ? 502 : response.status;
  return NextResponse.json(
    {
      statusCode,
      errorCode: typeof body?.errorCode === 'string' ? body.errorCode : 'HTTP_' + response.status,
      ...(resolvedRequestId ? { requestId: resolvedRequestId } : {}),
      ...(field ? { field } : {}),
      ...(feature ? { feature } : {}),
      ...(missingFields && missingFields.length > 0 ? { missingFields } : {}),
      ...(errors && errors.length > 0 ? { errors } : {}),
      ...(Number.isFinite(seconds) && seconds > 0 ? { retryAfterSeconds: seconds } : {}),
    },
    {
      status: statusCode,
      headers: {
        ...(retryAfter ? { 'Retry-After': retryAfter } : {}),
        ...(resolvedRequestId ? { 'X-Request-Id': resolvedRequestId } : {}),
      },
    }
  );
}

function adminSession(data: Record<string, unknown>) {
  const user = data.user as { roles?: string[]; role?: string } | undefined;
  const roles = [...(Array.isArray(user?.roles) ? user.roles : []), user?.role];
  if (!roles.some((role) => typeof role === 'string' && VALID_ADMIN_ROLES.has(role))) return null;
  if (typeof data.accessToken !== 'string' || typeof data.refreshToken !== 'string') return null;
  try {
    const claims = JSON.parse(
      Buffer.from(data.accessToken.split('.')[1], 'base64url').toString('utf8')
    );
    if (claims.mfaVerified !== true) return null;
  } catch {
    return null;
  }
  return { user, accessToken: data.accessToken, refreshToken: data.refreshToken };
}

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

function setAdminCookies(
  res: NextResponse,
  accessToken: string,
  refreshToken: string | undefined,
  secure: boolean
): void {
  res.cookies.set(ACCESS_COOKIE, accessToken, {
    httpOnly: true,
    secure,
    sameSite: 'strict',
    path: '/',
    maxAge: 60 * 15,
  });
  if (refreshToken) {
    res.cookies.set(REFRESH_COOKIE, refreshToken, {
      httpOnly: true,
      secure,
      sameSite: 'strict',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
  }
}

function clearAdminCookies(res: NextResponse, secure: boolean): void {
  const expired = {
    httpOnly: true,
    secure,
    sameSite: 'strict' as const,
    path: '/',
    maxAge: 0,
  };
  setMfaCookie(res, '', secure);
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
      const requestHost = req.headers.get('host');
      const isSameHost =
        originUrl.host === requestHost && originUrl.protocol === req.nextUrl.protocol;
      if (originUrl.origin !== req.nextUrl.origin && !isSameHost) {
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

type RotateResult =
  { ok: true; accessToken: string; refreshToken: string } | { ok: false; errorCode?: string };

async function rotateWithBackend(refreshToken: string, requestId?: string): Promise<RotateResult> {
  const baseUrl = getBackendBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-Background-Request': '1',
        ...(requestId ? { 'X-Request-Id': requestId } : {}),
      },
      body: JSON.stringify({ refreshToken }),
      cache: 'no-store',
      redirect: 'error',
    });
    const data = (await res.json().catch(() => null)) as {
      accessToken?: string;
      refreshToken?: string;
      errorCode?: string;
    } | null;
    if (!res.ok) {
      return {
        ok: false,
        errorCode: typeof data?.errorCode === 'string' ? data.errorCode : undefined,
      };
    }
    if (!data?.accessToken || !data?.refreshToken) return { ok: false };
    const claims = JSON.parse(
      Buffer.from(data.accessToken.split('.')[1], 'base64url').toString('utf8')
    );
    if (claims.mfaVerified !== true) return { ok: false };
    return { ok: true, accessToken: data.accessToken, refreshToken: data.refreshToken };
  } catch {
    return { ok: false };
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

  const secure = isSecureCookie(req);
  const baseUrl = getBackendBaseUrl();
  const targetUrl = `${baseUrl}${match.subPath}${req.nextUrl.search}`;

  if (match.subPath === '/auth/login') {
    try {
      const credentials = await req.json().catch(() => null);
      if (
        typeof credentials?.identifier !== 'string' ||
        typeof credentials?.password !== 'string'
      ) {
        return applyNoStore(NextResponse.json({ errorCode: 'BAD_REQUEST' }, { status: 400 }));
      }
      const upstream = await fetch(baseUrl + '/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: credentials.identifier,
          password: credentials.password,
          portal: 'admin',
          platform: 'web',
        }),
        cache: 'no-store',
        redirect: 'error',
      });
      const data = await upstream.json().catch(() => null);
      const challenge =
        upstream.ok &&
        data?.mfaRequired === true &&
        typeof data.mfaToken === 'string' &&
        data.mfaToken.length > 0 &&
        typeof data.enrolled === 'boolean';
      const res = challenge
        ? NextResponse.json({ mfaRequired: true, enrolled: data.enrolled })
        : safeError(upstream, data);
      clearAdminCookies(res, secure);
      if (challenge) setMfaCookie(res, data.mfaToken, secure);
      return applyNoStore(res);
    } catch {
      return applyNoStore(NextResponse.json({ errorCode: 'BACKEND_UNREACHABLE' }, { status: 502 }));
    }
  }

  if (match.subPath.startsWith('/auth/mfa/') && !match.requiresAuth) {
    const mfaToken = req.cookies.get(MFA_COOKIE)?.value;
    if (!mfaToken)
      return applyNoStore(NextResponse.json({ errorCode: 'MFA_REQUIRED' }, { status: 401 }));
    const setup = match.subPath === '/auth/mfa/setup';
    const enrolling = match.subPath === '/auth/mfa/setup/verify';
    const input = setup ? {} : await req.json().catch(() => null);
    const validCode = typeof input?.code === 'string' && /^[0-9]{6}$/.test(input.code);
    const validRecovery =
      !enrolling &&
      typeof input?.recoveryCode === 'string' &&
      /^[A-Fa-f0-9]{5}-?[A-Fa-f0-9]{5}$/.test(input.recoveryCode);
    if (!setup && validCode === validRecovery)
      return applyNoStore(NextResponse.json({ errorCode: 'BAD_REQUEST' }, { status: 400 }));
    try {
      const upstream = await fetch(baseUrl + match.subPath, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mfaToken,
          ...(validCode ? { code: input.code } : {}),
          ...(validRecovery ? { recoveryCode: input.recoveryCode } : {}),
        }),
        cache: 'no-store',
        redirect: 'error',
      });
      const data = await upstream.json().catch(() => null);
      if (!upstream.ok || !data) return applyNoStore(safeError(upstream, data));
      if (
        setup &&
        typeof data.otpauthUri === 'string' &&
        data.otpauthUri.startsWith('otpauth://totp/')
      ) {
        return applyNoStore(
          NextResponse.json({ otpauthUri: data.otpauthUri, expiresAt: data.expiresAt })
        );
      }
      const session = setup ? null : adminSession(data);
      const codes =
        enrolling &&
        Array.isArray(data.recoveryCodes) &&
        data.recoveryCodes.length === 10 &&
        data.recoveryCodes.every((code: unknown) => typeof code === 'string')
          ? data.recoveryCodes
          : undefined;
      if (!session || (enrolling && !codes))
        return applyNoStore(
          NextResponse.json({ errorCode: 'INVALID_AUTH_RESPONSE' }, { status: 502 })
        );
      const res = NextResponse.json({
        user: session.user,
        ...(codes ? { recoveryCodes: codes } : {}),
      });
      setMfaCookie(res, '', secure);
      setAdminCookies(res, session.accessToken, session.refreshToken, secure);
      return applyNoStore(res);
    } catch {
      return applyNoStore(NextResponse.json({ errorCode: 'BACKEND_UNREACHABLE' }, { status: 502 }));
    }
  }

  // Special BFF Auth Handling: Refresh
  if (match.subPath === '/auth/refresh' && req.method.toUpperCase() === 'POST') {
    const reqId = req.headers.get('x-request-id') || crypto.randomUUID();
    const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;
    if (!refreshToken) {
      const res = NextResponse.json(
        { statusCode: 401, errorCode: 'SESSION_EXPIRED', requestId: reqId },
        { status: 401 }
      );
      clearAdminCookies(res, secure);
      return applyNoStore(res);
    }
    const rotated = await rotateWithBackend(refreshToken, reqId);
    if (!rotated.ok) {
      const res = NextResponse.json(
        {
          statusCode: 401,
          errorCode: rotated.errorCode || 'SESSION_EXPIRED',
          requestId: reqId,
        },
        { status: 401 }
      );
      clearAdminCookies(res, secure);
      return applyNoStore(res);
    }
    const res = NextResponse.json({ ok: true }, { status: 200 });
    setAdminCookies(res, rotated.accessToken, rotated.refreshToken, secure);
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
    clearAdminCookies(res, secure);
    return applyNoStore(res);
  }

  // Authenticated Proxy Routes
  const reqId = req.headers.get('x-request-id') || crypto.randomUUID();
  const isBackground = req.headers.get('x-background-request') === '1';
  let accessToken = req.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;
  let rotated: { accessToken: string; refreshToken: string } | null = null;

  if (match.requiresAuth && !accessToken && refreshToken) {
    const rotateRes = await rotateWithBackend(refreshToken, reqId);
    if (rotateRes.ok) {
      rotated = { accessToken: rotateRes.accessToken, refreshToken: rotateRes.refreshToken };
      accessToken = rotateRes.accessToken;
    } else if (
      rotateRes.errorCode === 'SESSION_IDLE_TIMEOUT' ||
      rotateRes.errorCode === 'SESSION_EXPIRED'
    ) {
      const expiredRes = NextResponse.json(
        { statusCode: 401, errorCode: rotateRes.errorCode, requestId: reqId },
        { status: 401 }
      );
      clearAdminCookies(expiredRes, secure);
      return applyNoStore(expiredRes);
    }
  }

  if (match.requiresAuth && !accessToken) {
    return applyNoStore(
      NextResponse.json(
        { statusCode: 401, errorCode: 'UNAUTHORIZED', requestId: reqId },
        { status: 401 }
      )
    );
  }

  const hasBody = !['GET', 'HEAD'].includes(req.method.toUpperCase());
  const rawBody = hasBody ? await req.text().catch(() => undefined) : undefined;

  const buildHeaders = (token?: string): Record<string, string> => {
    const h: Record<string, string> = {
      Accept: req.headers.get('accept') || 'application/json',
      'X-Request-Id': reqId,
    };
    if (isBackground) {
      h['X-Background-Request'] = '1';
    }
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
      redirect: 'error',
    });

    let errJson: Record<string, unknown> | null = !backendRes.ok
      ? await backendRes.json().catch(() => null)
      : null;
    const upstreamErrCode = typeof errJson?.errorCode === 'string' ? errJson.errorCode : undefined;
    const isIdleOrExpired =
      upstreamErrCode === 'SESSION_IDLE_TIMEOUT' || upstreamErrCode === 'SESSION_EXPIRED';

    if (
      match.requiresAuth &&
      backendRes.status === 401 &&
      !isIdleOrExpired &&
      refreshToken &&
      !rotated &&
      match.subPath !== '/auth/mfa/recovery-codes/regenerate'
    ) {
      const rotateRes = await rotateWithBackend(refreshToken, reqId);
      if (rotateRes.ok) {
        rotated = { accessToken: rotateRes.accessToken, refreshToken: rotateRes.refreshToken };
        backendRes = await fetch(targetUrl, {
          method: req.method,
          headers: buildHeaders(rotated.accessToken),
          body: hasBody && rawBody ? rawBody : undefined,
          cache: 'no-store',
          redirect: 'error',
        });
        errJson = !backendRes.ok ? await backendRes.json().catch(() => null) : null;
      } else if (
        rotateRes.errorCode === 'SESSION_IDLE_TIMEOUT' ||
        rotateRes.errorCode === 'SESSION_EXPIRED'
      ) {
        const expiredRes = NextResponse.json(
          { statusCode: 401, errorCode: rotateRes.errorCode, requestId: reqId },
          { status: 401 }
        );
        clearAdminCookies(expiredRes, secure);
        return applyNoStore(expiredRes);
      }
    }

    if (!backendRes.ok && match.subPath === '/auth/mfa/recovery-codes/regenerate') {
      return applyNoStore(safeError(backendRes, errJson, reqId));
    }
    const contentType = backendRes.headers.get('content-type') || 'application/json';
    const upstreamReqId = backendRes.headers.get('x-request-id') || reqId;
    const response = !backendRes.ok
      ? safeError(backendRes, errJson, reqId)
      : new NextResponse(
          backendRes.status === 204 || backendRes.status === 205 ? null : backendRes.body,
          {
            status: backendRes.status,
            headers: {
              'Content-Type': contentType,
              ...(upstreamReqId ? { 'X-Request-Id': upstreamReqId } : {}),
              ...(backendRes.headers.get('content-disposition')
                ? { 'Content-Disposition': backendRes.headers.get('content-disposition')! }
                : {}),
            },
          }
        );

    if (rotated) {
      setAdminCookies(response, rotated.accessToken, rotated.refreshToken, secure);
    } else if (
      match.requiresAuth &&
      backendRes.status === 401 &&
      match.subPath !== '/auth/mfa/recovery-codes/regenerate'
    ) {
      clearAdminCookies(response, secure);
    }

    return applyNoStore(response);
  } catch {
    return applyNoStore(
      NextResponse.json(
        { statusCode: 502, errorCode: 'SERVER_UNREACHABLE', requestId: reqId },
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
