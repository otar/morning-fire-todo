// A self-test file of the layer rules (D-129). See lint-fixtures/src/aggregates/.
import { tracing, waitUntil } from 'cloudflare:workers';
// eslint-disable-next-line no-restricted-imports -- only tracing and waitUntil come from cloudflare:workers (D-129)
import { env } from 'cloudflare:workers';
// eslint-disable-next-line no-restricted-imports -- a middleware function dispatches no command (D-129)
import { command } from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- a middleware function dispatches no query (D-129)
import { query } from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- a middleware function imports no message (D-129)
import RegisterUser from '#/commands/RegisterUser.js';

export function selfTest(message, next) {
  return next();
}

export function readModel() {
  // eslint-disable-next-line no-restricted-syntax -- only a query handler and a projection use a read-model binding (D-21, D-23, D-124, D-129)
  return env.SELF_TEST_READ_MODEL.getByName('global');
}
