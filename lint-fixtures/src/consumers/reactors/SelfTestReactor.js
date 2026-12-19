// A self-test file of the layer rules (D-129). See lint-fixtures/src/aggregates/.
import { command } from '@otar/zeg';
import { ConsumerError, EventConsumer } from 'durable-events';
import SendWelcomeEmail from '#/commands/SendWelcomeEmail.js';
import UserRegistered from '#/events/UserRegistered.js';
// eslint-disable-next-line no-restricted-imports -- a reactor reads no read model: no query (D-124)
import { query } from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- a reactor has no bindings (D-124)
import { env } from 'cloudflare:workers';
// eslint-disable-next-line no-restricted-imports -- a reactor imports no query (D-129)
import GetUser from '#/queries/GetUser.js';
// eslint-disable-next-line no-restricted-imports -- a reactor imports no handler (D-25)
import SendWelcomeEmailHandler from '#/commands/SendWelcomeEmailHandler.js';
// eslint-disable-next-line no-restricted-imports -- a reactor loads no aggregate (D-22, D-24)
import UserAggregateRoot from '#/aggregates/UserAggregateRoot.js';
// eslint-disable-next-line no-restricted-imports -- a consumer does not depend on a second consumer (D-124)
import OtherReactor from '#/consumers/reactors/OtherReactor.js';
// eslint-disable-next-line no-restricted-imports -- the table does not name this package (D-129)
import { Resend } from 'resend';

export default class SelfTestReactor extends EventConsumer {
  static replay = false;

  /** @param {import('durable-events').Recorded} event */
  async handle(event) {
    if (!(event instanceof UserRegistered)) {
      return;
    }
    try {
      await command(new SendWelcomeEmail({ userUlid: event.meta.aggregateUlid }));
    } catch (error) {
      if (error instanceof ConsumerError) {
        return;
      }
      throw error;
    }
    // eslint-disable-next-line no-restricted-syntax -- a reactor reads no read model (D-124)
    await env.SELF_TEST_READ_MODEL.getByName('global').getUser(event.meta.aggregateUlid);
  }

  eventStore() {
    // eslint-disable-next-line no-restricted-syntax -- only durable-events uses the binding of the event store (D-54)
    return env.SELF_TEST_EVENT_STORE;
  }

  allBindings() {
    // eslint-disable-next-line no-restricted-syntax -- env only in the form env.NAME (D-26, D-129)
    return env;
  }
}
