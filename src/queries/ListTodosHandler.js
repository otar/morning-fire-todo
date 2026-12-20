// Reads one page of the todos of a user from the read model (D-23).
import { env } from 'cloudflare:workers';

export default class ListTodosHandler {
  /** @param {import('./ListTodos.js').default} message */
  handle({ userUlid, limit, after }) {
    return env.TODOS_READ_MODEL.getByName('global').listTodos({
      ownerUlid: userUlid,
      limit,
      after,
    });
  }
}
