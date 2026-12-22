// A self-test file of the layer rules (D-129). See test/lint-fixtures/src/aggregates/.
// eslint-disable-next-line no-restricted-imports -- a helper has no bindings (D-129)
import { env } from 'cloudflare:workers';
// eslint-disable-next-line no-restricted-imports -- a helper imports no file of src/ (D-129)
import GetUser from '#/queries/GetUser.js';
// eslint-disable-next-line no-restricted-imports -- the table permits no import in a helper, also not from its folder (D-129)
import { html } from './html.js';
// eslint-disable-next-line no-restricted-imports -- a helper dispatches no command (D-129)
import { command } from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- a helper dispatches no query (D-129)
import { query } from '@otar/zeg';

export function readModel() {
  // eslint-disable-next-line no-restricted-syntax -- no read-model binding in a helper (D-21, D-23, D-124, D-129)
  return env.SELF_TEST_READ_MODEL;
}

export function allBindings() {
  // eslint-disable-next-line no-restricted-syntax -- env only in the form env.NAME (D-26, D-129)
  return env;
}

export function stubOf(namespace) {
  // eslint-disable-next-line no-restricted-syntax -- only the helpers of src/lib/durableObjects.js call getByName() (D-62, D-139)
  return namespace.getByName('global');
}
