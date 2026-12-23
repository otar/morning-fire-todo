// Loads a todo. Then it calls rename() and save() in one chain. The todo records
// TodoRenamed (D-22, D-138).
import TodoAggregateRoot from '#/aggregates/TodoAggregateRoot.js';

export default class RenameTodoHandler {
  /** @param {import('./RenameTodo.js').default} message */
  async handle({ todoUlid, userUlid, title }) {
    const todo = await TodoAggregateRoot.load(todoUlid);
    await todo.rename(userUlid, title).save();
  }
}
