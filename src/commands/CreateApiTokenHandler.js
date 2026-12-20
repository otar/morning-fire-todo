// Sets the API token of a user in AuthStore. The new token replaces the old token (D-137). This
// handler uses no aggregate (D-22, D-58).
import { env } from 'cloudflare:workers';

export default class CreateApiTokenHandler {
  /** @param {import('./CreateApiToken.js').default} message */
  async handle({ userUlid, tokenHash }) {
    await env.AUTH_STORE.getByName('global').setApiToken({ userUlid, tokenHash });
  }
}
