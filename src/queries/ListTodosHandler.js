// Reads one page of the todos of a user from the read model (D-23).
import { env } from 'cloudflare:workers';
import { readModel } from '#/lib/durableObjects.js';

export default class ListTodosHandler {
  /** @param {import('./ListTodos.js').default} message */
  handle({ userUlid, limit, after }) {
    return readModel(env.TODOS_READ_MODEL).listTodos({
      ownerUlid: userUlid,
      limit,
      after,
    });
  }
}
