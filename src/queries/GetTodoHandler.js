// Reads one todo of a user from the read model (D-23). A todo of another user does not exist for
// this user (D-140).
import { env } from 'cloudflare:workers';

export default class GetTodoHandler {
  /** @param {import('./GetTodo.js').default} message */
  async handle({ todoUlid, userUlid }) {
    const todo = await env.TODOS_READ_MODEL.getByName('global').getTodo({
      ulid: todoUlid,
      ownerUlid: userUlid,
    });
    if (todo === null) {
      throw Object.assign(new Error('The todo does not exist.'), { code: 'NOT_FOUND' });
    }
    return todo;
  }
}
