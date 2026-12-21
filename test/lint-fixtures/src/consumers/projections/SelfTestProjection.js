// A self-test file of the layer rules (D-129). See test/lint-fixtures/src/aggregates/.
import { env } from 'cloudflare:workers';
import { EventConsumer } from 'durable-events';
import UserRegistered from '#/events/UserRegistered.js';
import { readModel } from '#/lib/durableObjects.js';
// eslint-disable-next-line no-restricted-imports -- from src/lib/, a projection imports only the helper of the read models (D-129, D-143)
import { hashToken } from '#/lib/auth.js';
// eslint-disable-next-line no-restricted-imports -- a projection dispatches no command (D-124, D-129)
import { command } from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- a projection dispatches no query (D-124, D-129)
import { query } from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- a consumer does not depend on a second consumer (D-124)
import OtherProjection from './OtherProjection.js';
// eslint-disable-next-line no-restricted-imports -- a consumer does not depend on a second consumer (D-124)
import SecondProjection from '#/consumers/projections/SecondProjection.js';
// eslint-disable-next-line no-restricted-imports -- a projection loads no aggregate (D-129)
import UserAggregateRoot from '#/aggregates/UserAggregateRoot.js';
// eslint-disable-next-line no-restricted-imports -- testEvent is only for the tests (D-86)
import { testEvent } from 'durable-events';
// eslint-disable-next-line no-restricted-imports -- the table does not name this package (D-129)
import { Resend } from 'resend';

export default class SelfTestProjection extends EventConsumer {
  /** @param {import('durable-events').Recorded} event */
  async handle(event) {
    if (event instanceof UserRegistered) {
      await readModel(env.SELF_TEST_READ_MODEL).addUser({
        ulid: event.meta.aggregateUlid,
      });
    }
  }

  stub() {
    // eslint-disable-next-line no-restricted-syntax -- a projection gets the stub with readModel() (D-62, D-143)
    return env.SELF_TEST_READ_MODEL.getByName('global');
  }

  eventStore() {
    // eslint-disable-next-line no-restricted-syntax -- only durable-events uses the binding of the event store (D-54)
    return env.SELF_TEST_EVENT_STORE;
  }

  byName(name) {
    // eslint-disable-next-line no-restricted-syntax -- env only in the form env.NAME (D-26, D-129)
    return env[name];
  }
}
