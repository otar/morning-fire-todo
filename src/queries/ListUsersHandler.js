// Reads one page of users from the read model (D-23).
import { env } from 'cloudflare:workers';

export default class ListUsersHandler {
  /** @param {import('./ListUsers.js').default} message */
  handle({ limit, after }) {
    return env.USERS_READ_MODEL.getByName('global').listUsers({ limit, after });
  }
}
