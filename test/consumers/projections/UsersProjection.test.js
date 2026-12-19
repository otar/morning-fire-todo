import { env } from 'cloudflare:workers';
import { testEvent, ulid } from 'durable-events';
import { describe, expect, it } from 'vitest';
import UsersProjection from '#/consumers/projections/UsersProjection.js';
import UserEmailChanged from '#/events/UserEmailChanged.js';
import UserRegistered from '#/events/UserRegistered.js';

describe('UsersProjection', () => {
  it('keeps the newer email address if an older event comes again', async () => {
    const projection = new UsersProjection();
    const aggregateUlid = ulid();

    await projection.handle(
      testEvent(new UserRegistered({ email: 'a@example.com' }), { aggregateUlid, version: 1 }),
    );
    await projection.handle(
      testEvent(new UserEmailChanged({ email: 'b@example.com' }), { aggregateUlid, version: 2 }),
    );
    await projection.handle(
      testEvent(new UserRegistered({ email: 'a@example.com' }), { aggregateUlid, version: 1 }),
    );

    const user = await env.USERS_READ_MODEL.getByName('global').getUser(aggregateUlid);
    expect(user).toEqual({ ulid: aggregateUlid, email: 'b@example.com' });
  });
});
