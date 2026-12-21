// Starts a todo, calls add(), and calls save() in one chain. The todo records TodoAdded (D-22,
// D-142). The handler returns nothing (D-29).
import TodoAggregateRoot from '#/aggregates/TodoAggregateRoot.js';

export default class AddTodoHandler {
  /** @param {import('./AddTodo.js').default} message */
  async handle({ todoUlid, userUlid, title }) {
    await TodoAggregateRoot.start(todoUlid).add(userUlid, title).save();
  }
}
