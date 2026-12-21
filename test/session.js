// A test helper for the route tests of more than one test folder (D-127, D-141). It makes a user
// with an account, a session, and an API token. It writes the store and the read model directly.
// Thus a route test needs no sign-up and no log-in. Each call uses a new ULID. Thus the tests of one
// file do not share a user (D-89).
import { env } from 'cloudflare:workers';
import { ulid } from 'durable-events';
import { hashToken, newToken } from '#/lib/auth.js';
import { readModel, store } from '#/lib/durableObjects.js';

/**
 * @returns {Promise<{ userUlid: string, email: string, cookie: string, authorization: string }>}
 */
export async function newSession() {
  const userUlid = ulid();
  const email = `${userUlid.toLowerCase()}@example.com`;
  const sessionToken = newToken();
  const apiToken = newToken();
  // The test logs in with the cookie and the header, not with the password. Thus the account needs
  // no real password hash.
  await store(env.AUTH_STORE).addAccount({ userUlid, email, passwordHash: 'none' });
  await store(env.AUTH_STORE).addSession({
    tokenHash: await hashToken(sessionToken),
    userUlid,
    expiresAt: Date.now() + 60 * 60 * 1000,
  });
  await store(env.AUTH_STORE).setApiToken({ userUlid, tokenHash: await hashToken(apiToken) });
  await readModel(env.USERS_READ_MODEL).addUser({ ulid: userUlid, email, version: 1 });
  return {
    userUlid,
    email,
    cookie: `session=${sessionToken}`,
    authorization: `Bearer ${apiToken}`,
  };
}
