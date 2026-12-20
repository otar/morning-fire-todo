import { describe, expect, it } from 'vitest';
import {
  expiredSessionCookie,
  hashPassword,
  hashToken,
  newToken,
  SESSION_MAX_AGE,
  sessionCookie,
  sessionTokenFrom,
  verifyPassword,
} from '#/lib/auth.js';

describe('the authentication helpers', () => {
  it('hashes a password with a random salt, and verifies it', async () => {
    const first = await hashPassword('correct horse');
    const second = await hashPassword('correct horse');

    expect(first).toMatch(/^pbkdf2-sha256\$100000\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$/);
    expect(first).not.toBe(second);
    expect(await verifyPassword('correct horse', first)).toBe(true);
    expect(await verifyPassword('wrong horse', first)).toBe(false);
  });

  it('returns false for an account without a hash, and for a hash that is not valid', async () => {
    expect(await verifyPassword('correct horse', null)).toBe(false);
    expect(await verifyPassword('correct horse', 'none')).toBe(false);
    expect(await verifyPassword('correct horse', 'pbkdf2-sha256$999999999$AA==$AA==')).toBe(false);
  });

  it('makes a new random token in base64url', () => {
    const first = newToken();

    expect(first).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(newToken()).not.toBe(first);
  });

  it('hashes a token with SHA-256, in hexadecimal', async () => {
    expect(await hashToken('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });

  it('makes the session cookie, and the cookie that deletes it', () => {
    expect(sessionCookie('t0ken')).toBe(
      `session=t0ken; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_MAX_AGE}`,
    );
    expect(SESSION_MAX_AGE).toBe(2592000);
    expect(expiredSessionCookie()).toBe(
      'session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0',
    );
  });

  it('reads the session token from a Cookie header', () => {
    expect(sessionTokenFrom('theme=dark; session=t0ken; other=1')).toBe('t0ken');
    expect(sessionTokenFrom('session=a=b')).toBe('a=b');
    expect(sessionTokenFrom('session=')).toBeNull();
    expect(sessionTokenFrom('theme=dark')).toBeNull();
    expect(sessionTokenFrom(null)).toBeNull();
  });
});
