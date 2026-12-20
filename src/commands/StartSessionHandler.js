// Verifies the password of an account and adds a session to AuthStore (D-137). This handler uses no
// aggregate, because a session is not in the event store (D-22, D-58). The same error comes for an
// unknown email address and for a wrong password. Thus the response does not show if an account
// has the email address.
import { env } from 'cloudflare:workers';
import { SESSION_MAX_AGE, verifyPassword } from '#/lib/auth.js';

export default class StartSessionHandler {
  /** @param {import('./StartSession.js').default} message */
  async handle({ email, password, tokenHash }) {
    const account = await env.AUTH_STORE.getByName('global').getAccount(email);
    const valid = await verifyPassword(password, account?.passwordHash ?? null);
    if (account === null || !valid) {
      throw Object.assign(new Error('The email address or the password is not correct.'), {
        code: 'INVALID_CREDENTIALS',
      });
    }
    await env.AUTH_STORE.getByName('global').addSession({
      tokenHash,
      userUlid: account.userUlid,
      expiresAt: Date.now() + SESSION_MAX_AGE * 1000,
    });
  }
}
