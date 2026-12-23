// Reads one user from the read model (D-23).
import { env } from 'cloudflare:workers';
import { readModel } from '#/lib/durableObjects.js';

export default class GetUserHandler {
  /** @param {import('./GetUser.js').default} message */
  async handle({ userUlid }) {
    const user = await readModel(env.USERS_READ_MODEL).getUser(userUlid);
    if (user === null) {
      throw Object.assign(new Error('The user does not exist.'), { code: 'NOT_FOUND' });
    }
    return user;
  }
}
