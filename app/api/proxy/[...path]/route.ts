import { NextRequest, NextResponse } from 'next/server';

const SAFE_PATH_SEGMENT_REGEX = /^[a-zA-Z0-9_\-.]+$/;
const PROHIBITED_SUBSTRINGS = [
  '..',
  './',
  '//',
  '%2e%2e',
  '%2f',
  '%5c',
  '169.254.169.254',
  'metadata.google.internal',
  'localhost',
  '127.0.0.1',
  '0.0.0.0',
];

function isSafePath(pathSegments: string[]): boolean {
  if (!Array.isArray(pathSegments) || pathSegments.length === 0) return false;

  for (const segment of pathSegments) {
    if (
      !segment ||
      segment.startsWith('.') ||
      segment.endsWith('.') ||
      !SAFE_PATH_SEGMENT_REGEX.test(segment)
    ) {
      return false;
    }
    const lower = segment.toLowerCase();
    for (const prohibited of PROHIBITED_SUBSTRINGS) {
      if (lower.includes(prohibited)) {
        return false;
      }
    }
  }
  return true;
}

function getTargetUrl(subPath: string, search: string): string {
  const internal = process.env.INTERNAL_API_BASE_URL;
  const baseUrl =
    internal && !internal.includes('backend:3000')
      ? internal
      : process.env.NEXT_PUBLIC_API_BASE_URL ||
        process.env.NEXT_PUBLIC_API_URL ||
        process.env.NEXT_PUBLIC_BACKEND_URL ||
        'https://api.healthdastaan.com/v1';

  return `${baseUrl.replace(/\/$/, '')}/${subPath}${search}`;
}

async function handleProxy(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;

  // 1. SSRF & Path Traversal Guard: strictly validate path segments
  if (!isSafePath(path)) {
    return NextResponse.json(
      {
        statusCode: 400,
        message: 'Invalid or prohibited API path parameters.',
        error: 'Bad Request',
      },
      { status: 400 }
    );
  }

  // 2. CSRF Guard: Protect state-mutating requests (POST, PUT, PATCH, DELETE)
  const method = req.method.toUpperCase();
  const isMutating = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);

  if (isMutating) {
    const secFetchSite = req.headers.get('sec-fetch-site');
    if (secFetchSite && secFetchSite === 'cross-site') {
      return NextResponse.json(
        {
          statusCode: 403,
          message: 'Cross-origin state modification prohibited (CSRF protection).',
          error: 'Forbidden',
        },
        { status: 403 }
      );
    }

    const origin = req.headers.get('origin');
    const host = req.headers.get('host');
    if (origin && host) {
      try {
        const originUrl = new URL(origin);
        const originHost = originUrl.host;
        const allowedHosts = [
          host,
          'healthdastaan.com',
          'admin.healthdastaan.com',
          'localhost:3000',
          '127.0.0.1:3000',
        ];

        const isTrusted =
          allowedHosts.includes(originHost) || originHost.endsWith('.healthdastaan.com');

        if (!isTrusted) {
          return NextResponse.json(
            {
              statusCode: 403,
              message: 'Untrusted origin request rejected (CSRF protection).',
              error: 'Forbidden',
            },
            { status: 403 }
          );
        }
      } catch {
        return NextResponse.json(
          {
            statusCode: 400,
            message: 'Malformed Origin header.',
            error: 'Bad Request',
          },
          { status: 400 }
        );
      }
    }
  }

  const subPath = path.join('/');
  const search = req.nextUrl.search;
  const targetUrl = getTargetUrl(subPath, search);

  const forwardHeaders = new Headers();
  req.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (
      lower !== 'host' &&
      lower !== 'connection' &&
      lower !== 'origin' &&
      lower !== 'referer' &&
      lower !== 'content-length' &&
      lower !== 'accept-encoding'
    ) {
      forwardHeaders.set(key, value);
    }
  });

  let body: string | undefined = undefined;
  if (method !== 'GET' && method !== 'HEAD') {
    try {
      body = await req.text();
    } catch {
      // Empty body
    }
  }

  try {
    let backendRes: Response;
    try {
      backendRes = await fetch(targetUrl, {
        method: req.method,
        headers: forwardHeaders,
        body,
      });
    } catch (networkError) {
      if (!targetUrl.startsWith('https://api.healthdastaan.com/v1')) {
        const fallbackUrl = `https://api.healthdastaan.com/v1/${subPath}${search}`;
        backendRes = await fetch(fallbackUrl, {
          method: req.method,
          headers: forwardHeaders,
          body,
        });
      } else {
        throw networkError;
      }
    }

    const responseText = await backendRes.text();
    const responseHeaders = new Headers();

    backendRes.headers.forEach((value, key) => {
      const lower = key.toLowerCase();
      if (
        lower !== 'content-encoding' &&
        lower !== 'content-length' &&
        lower !== 'transfer-encoding' &&
        lower !== 'connection' &&
        lower !== 'keep-alive' &&
        lower !== 'cross-origin-resource-policy' &&
        lower !== 'content-security-policy'
      ) {
        responseHeaders.set(key, value);
      }
    });

    // Tight CORS Policy: Never emit wildcard `*`.
    // Only reflect validated same-origin / trusted origin with credentials enabled.
    const requestOrigin = req.headers.get('origin');
    if (requestOrigin) {
      try {
        const originUrl = new URL(requestOrigin);
        const originHost = originUrl.host;
        const host = req.headers.get('host');
        if (
          originHost === host ||
          originHost.endsWith('.healthdastaan.com') ||
          originHost.includes('localhost')
        ) {
          responseHeaders.set('Access-Control-Allow-Origin', requestOrigin);
          responseHeaders.set('Access-Control-Allow-Credentials', 'true');
          responseHeaders.set('Vary', 'Origin');
        }
      } catch {
        // Disallow untrusted CORS
      }
    }

    responseHeaders.set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    responseHeaders.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, Accept');

    return new NextResponse(responseText, {
      status: backendRes.status,
      statusText: backendRes.statusText,
      headers: responseHeaders,
    });
  } catch {
    // Sanitized anti-reconnaissance response: never leak internal topology or hostnames
    return NextResponse.json(
      {
        statusCode: 502,
        message: 'Unable to connect to clinical backend services. Please try again shortly.',
        error: 'Bad Gateway',
      },
      { status: 502 }
    );
  }
}

export const GET = handleProxy;
export const POST = handleProxy;
export const PUT = handleProxy;
export const PATCH = handleProxy;
export const DELETE = handleProxy;
export const OPTIONS = handleProxy;
