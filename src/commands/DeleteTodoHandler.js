// Loads a todo. Then it calls delete() and save() in one chain. The todo records
// TodoDeleted (D-22, D-138).
import TodoAggregateRoot from '#/aggregates/TodoAggregateRoot.js';

export default class DeleteTodoHandler {
  /** @param {import('./DeleteTodo.js').default} message */
  async handle({ todoUlid, userUlid }) {
    const todo = await TodoAggregateRoot.load(todoUlid);
    await todo.delete(userUlid).save();
  }
}
