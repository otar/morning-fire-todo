// A self-test file of the layer rules (D-129). See test/lint-fixtures/src/aggregates/.
import { env } from 'cloudflare:workers';
import { hashToken } from '#/lib/auth.js';
import { store } from '#/lib/durableObjects.js';
import { route } from '#/lib/routes.js';
// eslint-disable-next-line no-restricted-imports -- from src/lib/, the authentication guard imports only auth.js, durableObjects.js, and routes.js (D-129, T-02)
import { html } from '#/lib/html.js';
// eslint-disable-next-line no-restricted-imports -- the authentication guard dispatches no command (D-25, D-135)
import { command } from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- the authentication guard dispatches no query (D-25, D-135)
import { query } from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- only env comes from cloudflare:workers (D-129)
import { waitUntil } from 'cloudflare:workers';
// eslint-disable-next-line no-restricted-imports -- the authentication guard imports no message (D-129)
import GetUser from '#/queries/GetUser.js';
// eslint-disable-next-line no-restricted-imports -- the authentication guard loads no aggregate (D-129)
import UserAggregateRoot from '#/aggregates/UserAggregateRoot.js';
// eslint-disable-next-line no-restricted-imports -- the authentication guard imports no store class (D-129)
import { AuthStore } from '#/stores/AuthStore.js';
// eslint-disable-next-line no-restricted-imports -- the authentication guard imports no controller (D-129)
import { getUserController } from '#/http/controllers/web/users.js';
// eslint-disable-next-line no-restricted-imports -- the table does not name this package (D-129)
import { Resend } from 'resend';

// The guard gets the stub of the store with store(), and the path of a public route with route(). It
// hashes the token of the request. These lines are correct (D-135, D-139, D-141, T-02).
export async function authenticationGuard(request) {
  if (new URL(request.url).pathname === route('login.show')) {
    return;
  }
  const user = await store(env.AUTH_STORE).getSessionUser(
    await hashToken(request.headers.get('cookie')),
  );
  if (user === null) {
    throw Object.assign(new Error('Log in first.'), { code: 'UNAUTHENTICATED' });
  }
  request.user = user;
}

export function storeStub() {
  // eslint-disable-next-line no-restricted-syntax -- the guard gets the stub of the store with store() (D-62, D-139)
  return env.AUTH_STORE.getByName('global');
}

export function readModel() {
  // eslint-disable-next-line no-restricted-syntax -- no read-model binding in the authentication guard (D-21, D-23, D-129, D-135)
  return env.SELF_TEST_READ_MODEL;
}

export function eventStore() {
  // eslint-disable-next-line no-restricted-syntax -- only durable-events uses the binding of the event store (D-54)
  return env.SELF_TEST_EVENT_STORE;
}

export function allBindings() {
  // eslint-disable-next-line no-restricted-syntax -- env only in the form env.NAME (D-26, D-129)
  return env;
}
