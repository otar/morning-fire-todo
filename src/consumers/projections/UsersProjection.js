// Writes each user event to UsersReadModel (D-56).
import { env } from 'cloudflare:workers';
import { EventConsumer } from 'durable-events';
import UserRegistered from '#/events/UserRegistered.js';
import { readModel } from '#/lib/durableObjects.js';

export default class UsersProjection extends EventConsumer {
  /** @param {import('durable-events').Recorded} event */
  async handle(event) {
    switch (true) {
      case event instanceof UserRegistered:
        await readModel(env.USERS_READ_MODEL).addUser({
          ulid: event.meta.aggregateUlid,
          email: event.email,
          version: event.meta.version,
        });
        break;
    }
  }
}
