// Starts a todo, calls add(), and calls save(). The todo records TodoAdded (D-22). The handler
// returns nothing (D-29).
import TodoAggregateRoot from '#/aggregates/TodoAggregateRoot.js';

export default class AddTodoHandler {
  /** @param {import('./AddTodo.js').default} message */
  async handle({ todoUlid, userUlid, title }) {
    const todo = TodoAggregateRoot.start(todoUlid);
    todo.add(userUlid, title);
    await todo.save();
  }
}
