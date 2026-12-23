// A self-test file of the layer rules (D-129). See test/lint-fixtures/src/aggregates/.
import { getUserController } from '#/http/controllers/web/users.js';
import { named } from '#/lib/routes.js';
// eslint-disable-next-line no-restricted-imports -- the web routes use only web controllers (D-47)
import { registerUserController } from '#/http/controllers/api/users.js';
// eslint-disable-next-line no-restricted-imports -- from src/lib/, a routes file imports only routes.js (D-129, D-141)
import { html } from '#/lib/html.js';
// eslint-disable-next-line no-restricted-imports -- a routes file dispatches no command (D-129)
import { command } from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- a routes file dispatches no query (D-129)
import { query } from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- a routes file imports no message (D-129)
import RegisterUser from '#/commands/RegisterUser.js';
// eslint-disable-next-line no-restricted-imports -- the type of the router is a JSDoc type (D-129)
import { Router } from 'itty-router';
// eslint-disable-next-line no-restricted-imports -- a routes file has no bindings (D-129)
import { env } from 'cloudflare:workers';

const PATH = '/users/:ulid';

/** @param {import('itty-router').RouterType} router */
export function webRoutes(router) {
  // named() gives each route its name and its path. This form is correct (D-141).
  router.get(named('users.show', '/users/:ulid'), getUserController);
  // eslint-disable-next-line no-restricted-syntax -- a path as text (D-141)
  router.get('/users/:ulid', getUserController);
  // eslint-disable-next-line no-restricted-syntax -- a path in a variable (D-141)
  router.get(PATH, getUserController);
  // eslint-disable-next-line no-restricted-syntax -- a path from a second function (D-141)
  router.get(String('/users'), getUserController);
  // eslint-disable-next-line no-restricted-syntax -- more text after the path of named() (D-141)
  router.get(`${named('users.email', '/users/:ulid')}/email`, getUserController);
}

export function readModel() {
  // eslint-disable-next-line no-restricted-syntax -- only a query handler and a projection use a read-model binding (D-21, D-23, D-124, D-129)
  return env.SELF_TEST_READ_MODEL;
}
