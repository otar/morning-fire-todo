// Reads one user from the read model (D-23).
import { env } from 'cloudflare:workers';

export default class GetUserHandler {
  /** @param {import('./GetUser.js').default} message */
  async handle({ userUlid }) {
    const user = await env.USERS_READ_MODEL.getByName('global').getUser(userUlid);
    if (user === null) {
      throw Object.assign(new Error('The user does not exist.'), { code: 'NOT_FOUND' });
    }
    return user;
  }
}
