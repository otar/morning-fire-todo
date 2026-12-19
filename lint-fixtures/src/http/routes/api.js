// A self-test file of the layer rules (D-129). See lint-fixtures/src/aggregates/.
import { getUserController } from '#/http/controllers/api/users.js';
// eslint-disable-next-line no-restricted-imports -- the API routes use only API controllers (D-47)
import { getUserController as getUserPage } from '#/http/controllers/web/users.js';
// eslint-disable-next-line no-restricted-imports -- a routes file dispatches no command (D-129)
import { command } from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- a routes file dispatches no query (D-129)
import { query } from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- a routes file imports no message (D-129)
import GetUser from '#/queries/GetUser.js';
// eslint-disable-next-line no-restricted-imports -- the type of the router is a JSDoc type (D-129)
import { Router } from 'itty-router';
// eslint-disable-next-line no-restricted-imports -- a routes file has no bindings (D-129)
import { env } from 'cloudflare:workers';

/** @param {import('itty-router').RouterType} router */
export function apiRoutes(router) {
  router.get('/users/:ulid', getUserController);
}

export function readModel() {
  // eslint-disable-next-line no-restricted-syntax -- only a query handler and a projection use a read-model binding (D-21, D-23, D-124, D-129)
  return env.SELF_TEST_READ_MODEL.getByName('global');
}
