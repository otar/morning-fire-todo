// A self-test file of the layer rules (D-129). See test/lint-fixtures/src/aggregates/.
import { getUserController } from '#/http/controllers/api/users.js';
import { named } from '#/lib/routes.js';
// eslint-disable-next-line no-restricted-imports -- the API routes use only API controllers (D-47)
import { getUserController as getUserPage } from '#/http/controllers/web/users.js';
// eslint-disable-next-line no-restricted-imports -- from src/lib/, a routes file imports only routes.js (D-129, D-141)
import { html } from '#/lib/html.js';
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
  // named() gives each route its name and its path, also in a chain. These forms are correct (D-141).
  router.get(named('api.users.show', '/users/:ulid'), getUserController);
  router
    .get(named('api.users.index', '/users'), getUserController)
    .post(named('api.users.store', '/users'), getUserController);
  // eslint-disable-next-line no-restricted-syntax -- a path as text for the method all (D-141)
  router.all('/users/:ulid', getUserController);
  // eslint-disable-next-line no-restricted-syntax -- a path as text for the method delete (D-141)
  router.delete('/users/:ulid', getUserController);
  // eslint-disable-next-line no-restricted-syntax -- a path as text for the method get (D-141)
  router.get('/users/:ulid', getUserController);
  // eslint-disable-next-line no-restricted-syntax -- a path as text for the method head (D-141)
  router.head('/users/:ulid', getUserController);
  // eslint-disable-next-line no-restricted-syntax -- a path as text for the method options (D-141)
  router.options('/users/:ulid', getUserController);
  // eslint-disable-next-line no-restricted-syntax -- a path as text for the method patch (D-141)
  router.patch('/users/:ulid', getUserController);
  // eslint-disable-next-line no-restricted-syntax -- a path as text for the method post (D-141)
  router.post('/users/:ulid', getUserController);
  // eslint-disable-next-line no-restricted-syntax -- a path as text for the method put (D-141)
  router.put('/users/:ulid', getUserController);
  // eslint-disable-next-line no-restricted-syntax -- a path as text in a chain (D-141)
  router
    .get(named('api.users.show', '/users/:ulid'), getUserController)
    .put('/users', getUserController);
}

export function readModel() {
  // eslint-disable-next-line no-restricted-syntax -- only a query handler and a projection use a read-model binding (D-21, D-23, D-124, D-129)
  return env.SELF_TEST_READ_MODEL;
}
