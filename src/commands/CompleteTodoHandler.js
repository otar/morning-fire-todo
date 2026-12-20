// Loads a todo, calls complete(), and calls save(). The todo records TodoCompleted (D-22).
import TodoAggregateRoot from '#/aggregates/TodoAggregateRoot.js';

export default class CompleteTodoHandler {
  /** @param {import('./CompleteTodo.js').default} message */
  async handle({ todoUlid, userUlid }) {
    const todo = await TodoAggregateRoot.load(todoUlid);
    todo.complete(userUlid);
    await todo.save();
  }
}
