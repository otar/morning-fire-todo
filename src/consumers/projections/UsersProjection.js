// Writes each user event to UsersReadModel (D-56).
import { env } from 'cloudflare:workers';
import { EventConsumer } from 'durable-events';
import UserEmailChanged from '#/events/UserEmailChanged.js';
import UserRegistered from '#/events/UserRegistered.js';

export default class UsersProjection extends EventConsumer {
  /** @param {import('durable-events').Recorded} event */
  async handle(event) {
    switch (true) {
      case event instanceof UserRegistered:
      case event instanceof UserEmailChanged:
        await env.USERS_READ_MODEL.getByName('global').addUser({
          ulid: event.meta.aggregateUlid,
          email: event.email,
          version: event.meta.version,
        });
        break;
    }
  }
}
