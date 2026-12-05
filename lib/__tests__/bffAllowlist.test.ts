import { describe, it, expect } from 'vitest';
import { matchAdminProxyRoute } from '../bff-allowlist';

describe('Admin BFF Proxy Allowlist', () => {
  const uuid = '11111111-1111-4111-8111-111111111111';

  it('allows documented admin and identity endpoints with exact HTTP methods', () => {
    expect(matchAdminProxyRoute(['auth', 'login'], 'POST').allowed).toBe(true);
    expect(matchAdminProxyRoute(['admin', 'practitioners'], 'GET').allowed).toBe(true);
    expect(matchAdminProxyRoute(['admin', 'practitioners', uuid, 'approve'], 'POST').allowed).toBe(
      true
    );
    expect(matchAdminProxyRoute(['admin', 'practitioners', uuid, 'reject'], 'POST').allowed).toBe(
      true
    );
    expect(
      matchAdminProxyRoute(['admin', 'practitioners', uuid, 'credentials', uuid], 'GET').allowed
    ).toBe(true);
    expect(matchAdminProxyRoute(['identity', 'merge'], 'POST').allowed).toBe(true);
  });

  it('rejects removed/non-existent routes, traversal, and non-allowlisted paths', () => {
    expect(matchAdminProxyRoute(['admin', 'metrics'], 'GET').allowed).toBe(false);
    expect(matchAdminProxyRoute(['admin', 'practitioner-verifications'], 'GET').allowed).toBe(
      false
    );
    expect(
      matchAdminProxyRoute(['admin', 'practitioners', uuid, 'verification'], 'PATCH').allowed
    ).toBe(false);
    expect(matchAdminProxyRoute(['phr', 'me'], 'GET').allowed).toBe(false);
    expect(matchAdminProxyRoute(['admin', '..', 'secrets'], 'GET').allowed).toBe(false);
    expect(matchAdminProxyRoute(['admin', 'users'], 'DELETE').allowed).toBe(false);
  });
});
