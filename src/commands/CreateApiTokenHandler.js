// Sets the API token of a user in AuthStore. The new token replaces the old token (T-02). This
// handler uses no aggregate (D-22, D-58).
import { env } from 'cloudflare:workers';
import { store } from '#/lib/durableObjects.js';

export default class CreateApiTokenHandler {
  /** @param {import('./CreateApiToken.js').default} message */
  async handle({ userUlid, tokenHash }) {
    await store(env.AUTH_STORE).setApiToken({ userUlid, tokenHash });
  }
}
