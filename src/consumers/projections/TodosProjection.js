// Writes each todo event to TodosReadModel. Each write has a version guard (D-56, D-140).
import { env } from 'cloudflare:workers';
import { EventConsumer } from 'durable-events';
import TodoAdded from '#/events/TodoAdded.js';
import TodoCompleted from '#/events/TodoCompleted.js';
import TodoDeleted from '#/events/TodoDeleted.js';
import TodoRenamed from '#/events/TodoRenamed.js';
import TodoReopened from '#/events/TodoReopened.js';
import { readModel } from '#/lib/durableObjects.js';

export default class TodosProjection extends EventConsumer {
  /** @param {import('durable-events').Recorded} event */
  async handle(event) {
    const ulid = event.meta.aggregateUlid;
    const version = event.meta.version;
    switch (true) {
      case event instanceof TodoAdded:
        await readModel(env.TODOS_READ_MODEL).addTodo({
          ulid,
          ownerUlid: event.ownerUlid,
          title: event.title,
          version,
        });
        break;
      case event instanceof TodoRenamed:
        await readModel(env.TODOS_READ_MODEL).putTodoTitle({
          ulid,
          title: event.title,
          version,
        });
        break;
      case event instanceof TodoCompleted:
      case event instanceof TodoReopened:
        await readModel(env.TODOS_READ_MODEL).putTodoDone({
          ulid,
          done: event instanceof TodoCompleted,
          version,
        });
        break;
      case event instanceof TodoDeleted:
        await readModel(env.TODOS_READ_MODEL).markTodoDeleted({ ulid, version });
        break;
    }
  }
}
