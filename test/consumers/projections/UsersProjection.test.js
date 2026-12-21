import { env } from 'cloudflare:workers';
import { testEvent, ulid } from 'durable-events';
import { describe, expect, it } from 'vitest';
import UsersProjection from '#/consumers/projections/UsersProjection.js';
import UserRegistered from '#/events/UserRegistered.js';
import { readModel } from '#/lib/durableObjects.js';

describe('UsersProjection', () => {
  it('writes the user, and the same event again changes nothing', async () => {
    const projection = new UsersProjection();
    const aggregateUlid = ulid();
    const event = testEvent(new UserRegistered({ email: 'a@example.com' }), {
      aggregateUlid,
      version: 1,
    });

    await projection.handle(event);
    await projection.handle(event);

    const user = await readModel(env.USERS_READ_MODEL).getUser(aggregateUlid);
    expect(user).toEqual({ ulid: aggregateUlid, email: 'a@example.com' });
  });
});
