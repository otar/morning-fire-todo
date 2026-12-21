// Deletes the API token of a user from AuthStore (D-137). This handler uses no aggregate (D-22,
// D-58).
import { env } from 'cloudflare:workers';
import { store } from '#/lib/durableObjects.js';

export default class RevokeApiTokenHandler {
  /** @param {import('./RevokeApiToken.js').default} message */
  async handle({ userUlid }) {
    await store(env.AUTH_STORE).deleteApiToken(userUlid);
  }
}
