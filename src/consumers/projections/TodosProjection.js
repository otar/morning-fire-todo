// Writes each todo event to TodosReadModel. Each write has a version guard (D-56, D-140).
import { env } from 'cloudflare:workers';
import { EventConsumer } from 'durable-events';
import TodoAdded from '#/events/TodoAdded.js';
import TodoCompleted from '#/events/TodoCompleted.js';
import TodoDeleted from '#/events/TodoDeleted.js';
import TodoRenamed from '#/events/TodoRenamed.js';
import TodoReopened from '#/events/TodoReopened.js';

export default class TodosProjection extends EventConsumer {
  /** @param {import('durable-events').Recorded} event */
  async handle(event) {
    const ulid = event.meta.aggregateUlid;
    const version = event.meta.version;
    switch (true) {
      case event instanceof TodoAdded:
        await env.TODOS_READ_MODEL.getByName('global').addTodo({
          ulid,
          ownerUlid: event.ownerUlid,
          title: event.title,
          version,
        });
        break;
      case event instanceof TodoRenamed:
        await env.TODOS_READ_MODEL.getByName('global').putTodoTitle({
          ulid,
          title: event.title,
          version,
        });
        break;
      case event instanceof TodoCompleted:
      case event instanceof TodoReopened:
        await env.TODOS_READ_MODEL.getByName('global').putTodoDone({
          ulid,
          done: event instanceof TodoCompleted,
          version,
        });
        break;
      case event instanceof TodoDeleted:
        await env.TODOS_READ_MODEL.getByName('global').markTodoDeleted({ ulid, version });
        break;
    }
  }
}
