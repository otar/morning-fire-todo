// Deletes the API token of a user from AuthStore (D-137). This handler uses no aggregate (D-22,
// D-58).
import { env } from 'cloudflare:workers';

export default class RevokeApiTokenHandler {
  /** @param {import('./RevokeApiToken.js').default} message */
  async handle({ userUlid }) {
    await env.AUTH_STORE.getByName('global').deleteApiToken(userUlid);
  }
}
