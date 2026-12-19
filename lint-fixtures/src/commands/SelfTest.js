// A self-test file of the layer rules (D-129). See lint-fixtures/src/aggregates/.
// eslint-disable-next-line no-restricted-imports -- a message has no zod schema (D-30)
import { z } from 'zod';
// eslint-disable-next-line no-restricted-imports -- a message imports no module (D-129)
import UserRegistered from '#/events/UserRegistered.js';
// eslint-disable-next-line no-restricted-imports -- the table permits no import, also not a base message of the same folder (D-129)
import RegisterUser from './RegisterUser.js';
// eslint-disable-next-line no-restricted-imports -- a message dispatches no command (D-129)
import { command } from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- a message dispatches no query (D-129)
import { query } from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- a message has no bindings (D-129)
import { env } from 'cloudflare:workers';

export default class SelfTest {
  /** @param {{ userUlid: string }} fields */
  constructor({ userUlid }) {
    this.userUlid = userUlid;
  }

  readModel() {
    // eslint-disable-next-line no-restricted-syntax -- only a query handler and a projection use a read-model binding (D-21, D-23, D-124, D-129)
    return env.SELF_TEST_READ_MODEL.getByName('global');
  }
}
