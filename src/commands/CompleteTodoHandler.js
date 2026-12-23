// Loads a todo. Then it calls complete() and save() in one chain. The todo records
// TodoCompleted (D-22, D-138).
import TodoAggregateRoot from '#/aggregates/TodoAggregateRoot.js';

export default class CompleteTodoHandler {
  /** @param {import('./CompleteTodo.js').default} message */
  async handle({ todoUlid, userUlid }) {
    const todo = await TodoAggregateRoot.load(todoUlid);
    await todo.complete(userUlid).save();
  }
}
