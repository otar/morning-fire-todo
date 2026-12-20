// Loads a todo, calls reopen(), and calls save(). The todo records TodoReopened (D-22).
import TodoAggregateRoot from '#/aggregates/TodoAggregateRoot.js';

export default class ReopenTodoHandler {
  /** @param {import('./ReopenTodo.js').default} message */
  async handle({ todoUlid, userUlid }) {
    const todo = await TodoAggregateRoot.load(todoUlid);
    todo.reopen(userUlid);
    await todo.save();
  }
}
