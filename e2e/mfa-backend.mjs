import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { generateURI, verifySync } from 'otplib';

const secret = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP';
const codes = Array.from({ length: 10 }, (_, index) => 'ABCDE-0000' + index);
const challenges = new Map();
const sessions = new Map();
const user = {
  id: '629568d8-6b55-43d4-a977-98d8db237b37',
  email: 'admin.synthetic@healthdastaan.local',
  name: 'Synthetic Administrator',
  role: 'super_admin',
  roles: ['admin', 'super_admin'],
};

createServer(async (req, res) => {
  const path = new URL(req.url, 'http://127.0.0.1').pathname;
  const send = (status, body) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(body));
  };
  try {
    if (path === '/health') return send(200, { ok: true });
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : {};
    if (path === '/v1/auth/login' && req.method === 'POST') {
      if (body.portal !== 'admin' || body.password !== 'Synthetic@AdminPass2026') {
        return send(403, { errorCode: 'WRONG_PORTAL', message: 'Fixture private detail' });
      }
      const mfaToken = randomUUID();
      const enrolled = !body.identifier.startsWith('enrolment.');
      const profile = body.identifier.startsWith('compliance.')
        ? { ...user, role: 'compliance_admin', roles: ['admin', 'compliance_admin'] }
        : body.identifier.startsWith('verification.')
          ? { ...user, role: 'verification_admin', roles: ['admin', 'verification_admin'] }
          : user;
      challenges.set(mfaToken, { enrolled, consumed: false, profile });
      return send(200, { mfaRequired: true, enrolled, mfaToken });
    }
    if (path.startsWith('/v1/auth/mfa/') && !path.endsWith('/regenerate')) {
      const challenge = challenges.get(body.mfaToken);
      if (!challenge || challenge.consumed) return send(401, { errorCode: 'MFA_REQUIRED' });
      if (path.endsWith('/setup') && !challenge.enrolled) {
        return send(200, {
          otpauthUri: generateURI({ issuer: 'HealthDastaan', label: user.email, secret }),
          expiresAt: new Date(Date.now() + 300000).toISOString(),
        });
      }
      const enrolling = path.endsWith('/setup/verify');
      if (enrolling === challenge.enrolled) return send(403, { errorCode: 'MFA_REQUIRED' });
      if (
        !(body.code && verifySync({ secret, token: body.code, epochTolerance: 30 }).valid) &&
        !(challenge.enrolled && body.recoveryCode === codes[0])
      ) {
        return send(401, { errorCode: 'MFA_INVALID', message: 'Fixture private detail' });
      }
      challenge.consumed = true;
      const accessToken =
        'fixture.' +
        Buffer.from(
          JSON.stringify({ mfaVerified: true, roles: challenge.profile.roles, jti: randomUUID() })
        ).toString('base64url') +
        '.signature';
      sessions.set(accessToken, { profile: challenge.profile, usedCode: body.code });
      return send(200, {
        user: challenge.profile,
        accessToken,
        refreshToken: randomUUID(),
        ...(enrolling ? { recoveryCodes: codes } : {}),
      });
    }
    const session = sessions.get(req.headers.authorization?.slice(7));
    if (!session) return send(401, { errorCode: 'UNAUTHORIZED' });
    const { profile } = session;
    if (path === '/v1/auth/me') return send(200, profile);
    if (profile.role === 'compliance_admin' && path !== '/v1/admin/audit-logs')
      return send(403, { errorCode: 'FORBIDDEN' });
    if (path.endsWith('/regenerate')) {
      if (
        !body.code ||
        session.usedCode === body.code ||
        !verifySync({ secret, token: body.code, epochTolerance: 30 }).valid
      ) {
        return send(401, { errorCode: 'MFA_INVALID' });
      }
      session.usedCode = body.code;
      return send(200, { recoveryCodes: codes });
    }
    if (path.endsWith('/feature-flags')) return send(200, []);
    if (path.startsWith('/v1/admin/') || path.startsWith('/v1/identity/')) {
      return send(200, { items: [], meta: { page: 1, limit: 1, total: 42, totalPages: 42 } });
    }
    return send(404, { errorCode: 'NOT_FOUND' });
  } catch {
    return send(500, { errorCode: 'INTERNAL_SERVER_ERROR' });
  }
}).listen(3319, '127.0.0.1');
