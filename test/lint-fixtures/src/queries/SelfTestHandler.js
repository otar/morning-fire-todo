// A self-test file of the layer rules (D-129). See test/lint-fixtures/src/aggregates/.
import { env } from 'cloudflare:workers';
// eslint-disable-next-line no-restricted-imports -- only env comes from cloudflare:workers (D-129)
import { DurableObject } from 'cloudflare:workers';
// eslint-disable-next-line no-restricted-imports -- a handler imports only env from cloudflare:workers (D-129)
import { waitUntil } from 'cloudflare:workers';
// eslint-disable-next-line no-restricted-imports -- a query handler loads no aggregate (D-23)
import UserAggregateRoot from '#/aggregates/UserAggregateRoot.js';
// eslint-disable-next-line no-restricted-imports -- a handler dispatches no query (D-25)
import { query } from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- a handler dispatches no command (D-25)
import { command } from '@otar/zeg';
// eslint-disable-next-line no-restricted-syntax -- env keeps its name (D-26, D-129)
import { env as bindings } from 'cloudflare:workers';
import { readModel } from '#/lib/durableObjects.js';
// eslint-disable-next-line no-restricted-imports -- from src/lib/, a query handler imports only the helper of the read models (D-129, D-143)
import { html } from '#/lib/html.js';

export default class SelfTestHandler {
  /** @param {{ userUlid: string }} message */
  handle({ userUlid }) {
    return readModel(env.SELF_TEST_READ_MODEL).getUser(userUlid);
  }

  stub() {
    // eslint-disable-next-line no-restricted-syntax -- a query handler gets the stub with readModel() (D-62, D-143)
    return env.SELF_TEST_READ_MODEL.getByName('global');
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
