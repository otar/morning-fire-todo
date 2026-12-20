// Loads a todo, calls delete(), and calls save(). The todo records TodoDeleted (D-22).
import TodoAggregateRoot from '#/aggregates/TodoAggregateRoot.js';

export default class DeleteTodoHandler {
  /** @param {import('./DeleteTodo.js').default} message */
  async handle({ todoUlid, userUlid }) {
    const todo = await TodoAggregateRoot.load(todoUlid);
    todo.delete(userUlid);
    await todo.save();
  }
}
