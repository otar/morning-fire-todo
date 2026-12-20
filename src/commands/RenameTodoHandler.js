// Loads a todo, calls rename(), and calls save(). The todo records TodoRenamed (D-22).
import TodoAggregateRoot from '#/aggregates/TodoAggregateRoot.js';

export default class RenameTodoHandler {
  /** @param {import('./RenameTodo.js').default} message */
  async handle({ todoUlid, userUlid, title }) {
    const todo = await TodoAggregateRoot.load(todoUlid);
    todo.rename(userUlid, title);
    await todo.save();
  }
}
