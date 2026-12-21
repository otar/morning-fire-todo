// Deletes a session from AuthStore (D-137). This handler uses no aggregate (D-22, D-58).
import { env } from 'cloudflare:workers';
import { store } from '#/lib/durableObjects.js';

export default class EndSessionHandler {
  /** @param {import('./EndSession.js').default} message */
  async handle({ tokenHash }) {
    await store(env.AUTH_STORE).deleteSession(tokenHash);
  }
}
