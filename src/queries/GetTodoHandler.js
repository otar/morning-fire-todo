// Reads one todo of a user from the read model (D-23). A todo of another user does not exist for
// this user (T-05).
import { env } from 'cloudflare:workers';
import { readModel } from '#/lib/durableObjects.js';

export default class GetTodoHandler {
  /** @param {import('./GetTodo.js').default} message */
  async handle({ todoUlid, userUlid }) {
    const todo = await readModel(env.TODOS_READ_MODEL).getTodo({
      ulid: todoUlid,
      ownerUlid: userUlid,
    });
    if (todo === null) {
      throw Object.assign(new Error('The todo does not exist.'), { code: 'NOT_FOUND' });
    }
    return todo;
  }
}
