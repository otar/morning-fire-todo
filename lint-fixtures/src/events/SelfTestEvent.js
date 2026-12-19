// A self-test file of the layer rules (D-129). See lint-fixtures/src/aggregates/.
// eslint-disable-next-line no-restricted-imports -- an event has no zod schema (D-51)
import { z } from 'zod';
// eslint-disable-next-line no-restricted-imports -- an event imports no module (D-129)
import { ulid } from 'durable-events';
// eslint-disable-next-line no-restricted-imports -- an event dispatches no command (D-129)
import { command } from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- an event dispatches no query (D-129)
import { query } from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- an event has no bindings (D-129)
import { env } from 'cloudflare:workers';

export default class SelfTestEvent {
  readModel() {
    // eslint-disable-next-line no-restricted-syntax -- only a query handler and a projection use a read-model binding (D-21, D-23, D-124, D-129)
    return env.SELF_TEST_READ_MODEL.getByName('global');
  }
}
