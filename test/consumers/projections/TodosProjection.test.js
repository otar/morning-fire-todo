import { env } from 'cloudflare:workers';
import { testEvent, ulid } from 'durable-events';
import { describe, expect, it } from 'vitest';
import TodosProjection from '#/consumers/projections/TodosProjection.js';
import TodoAdded from '#/events/TodoAdded.js';
import TodoCompleted from '#/events/TodoCompleted.js';
import TodoDeleted from '#/events/TodoDeleted.js';
import TodoRenamed from '#/events/TodoRenamed.js';
import TodoReopened from '#/events/TodoReopened.js';
import { readModel } from '#/lib/durableObjects.js';

// The tests write to the instance 'global'. Each test uses new ULIDs (D-89).

describe('TodosProjection', () => {
  it('writes each event of a todo, and an older event that comes again changes nothing', async () => {
    const projection = new TodosProjection();
    const aggregateUlid = ulid();
    const ownerUlid = ulid();
    const added = testEvent(new TodoAdded({ ownerUlid, title: 'Buy milk' }), {
      aggregateUlid,
      version: 1,
    });

    await projection.handle(added);
    await projection.handle(
      testEvent(new TodoRenamed({ title: 'Buy bread' }), { aggregateUlid, version: 2 }),
    );
    await projection.handle(testEvent(new TodoCompleted(), { aggregateUlid, version: 3 }));
    await projection.handle(added);

    expect(
      await readModel(env.TODOS_READ_MODEL).getTodo({ ulid: aggregateUlid, ownerUlid }),
    ).toEqual({
      ulid: aggregateUlid,
      title: 'Buy bread',
      done: true,
    });

    await projection.handle(testEvent(new TodoReopened(), { aggregateUlid, version: 4 }));

    expect(
      await readModel(env.TODOS_READ_MODEL).getTodo({ ulid: aggregateUlid, ownerUlid }),
    ).toMatchObject({
      done: false,
    });

    await projection.handle(testEvent(new TodoDeleted(), { aggregateUlid, version: 5 }));

    expect(
      await readModel(env.TODOS_READ_MODEL).getTodo({ ulid: aggregateUlid, ownerUlid }),
    ).toBeNull();
  });
});
