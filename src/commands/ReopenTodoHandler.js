// Loads a todo. Then it calls reopen() and save() in one chain. The todo records
// TodoReopened (D-22, D-142).
import TodoAggregateRoot from '#/aggregates/TodoAggregateRoot.js';

export default class ReopenTodoHandler {
  /** @param {import('./ReopenTodo.js').default} message */
  async handle({ todoUlid, userUlid }) {
    const todo = await TodoAggregateRoot.load(todoUlid);
    await todo.reopen(userUlid).save();
  }
}
