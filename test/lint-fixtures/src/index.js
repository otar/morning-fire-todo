// A self-test file of the layer rules (D-129). See test/lint-fixtures/src/aggregates/.
import { Zeg } from '@otar/zeg';
import { ConsumerError, EventStore, redeliver, setupDurableEvents, stats } from 'durable-events';
import { router } from '#/http/router.js';
import { logDispatch } from '#/middleware/logDispatch.js';
// eslint-disable-next-line no-restricted-imports -- the Worker entry imports no controller (D-129)
import { getUserController } from '#/http/controllers/api/users.js';
// eslint-disable-next-line no-restricted-imports -- the Worker entry dispatches no command (D-129)
import { command } from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- the Worker entry dispatches no query (D-129)
import { query } from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- the Worker entry gets the events from the glob (D-129)
import UserRegistered from '#/events/UserRegistered.js';
// eslint-disable-next-line no-restricted-imports -- the Worker entry loads no aggregate (D-129)
import UserAggregateRoot from '#/aggregates/UserAggregateRoot.js';
// eslint-disable-next-line no-restricted-imports -- no file imports a handler (D-25), and the row does not permit #/queries/ (D-129)
import GetUserHandler from '#/queries/GetUserHandler.js';
// eslint-disable-next-line no-restricted-imports -- the Worker entry gives no bindings to the router (D-26)
import { env } from 'cloudflare:workers';
// eslint-disable-next-line no-restricted-imports -- the Worker entry does not import the name exports (D-129)
import { exports } from 'cloudflare:workers';
// eslint-disable-next-line no-restricted-syntax -- the router keeps its name (D-26, D-129)
import { router as main } from '#/http/router.js';

Zeg({
  commands: import.meta.glob('./commands/*.js', { eager: true }),
  middleware: [logDispatch],
});
setupDurableEvents({
  events: import.meta.glob('./events/*.js', { eager: true, import: 'default' }),
});

export { EventStore } from 'durable-events';
export { UsersReadModel } from '#/read-models/UsersReadModel.js';

// The form of the kit gives no error (D-26, D-129).
export const kitEntry = {
  fetch(request) {
    return router.fetch(request);
  },
  async scheduled() {
    await redeliver({ limit: 50 });
    await stats();
  },
};

// A method or a field of a class has the same rules as a method of an object literal (D-26, D-129).
class ClassEntry {
  // eslint-disable-next-line no-restricted-syntax -- fetch() has one parameter with the name request (D-26, D-129)
  fetch(request, bindings) {
    return router.fetch(request);
  }

  // eslint-disable-next-line no-restricted-syntax -- no getter or setter for fetch or scheduled (D-26, D-129)
  set scheduled(controller) {}
}

class FieldEntry {
  // eslint-disable-next-line no-restricted-syntax -- fetch() has one parameter with the name request (D-26, D-129)
  fetch = (request, bindings) => router.fetch(request);
}

// The default export of the Worker entry has the form export default { ... } (D-26, D-129). A
// module has only one default export. Thus this file has no line for export { worker as default }.
// eslint-disable-next-line no-restricted-syntax -- the default export is an object literal (D-26, D-129)
export default new ClassEntry();

export const getterEntry = {
  // eslint-disable-next-line no-restricted-syntax -- no getter or setter for fetch or scheduled (D-26, D-129)
  get fetch() {
    return null;
  },
};

// The Worker entry gives only the request to the router (D-26, D-129).
export const otherEntry = {
  // eslint-disable-next-line no-restricted-syntax -- fetch() has one parameter with the name request (D-26, D-129)
  fetch(request, bindings) {
    // eslint-disable-next-line no-restricted-syntax -- give only the request to the router (D-26, D-129)
    return router.fetch(request, bindings);
  },
  spread(...args) {
    // eslint-disable-next-line no-restricted-syntax -- give only the request to the router (D-26, D-129)
    return router.fetch(...args);
  },
  empty() {
    // eslint-disable-next-line no-restricted-syntax -- give only the request to the router (D-26, D-129)
    return router.fetch();
  },
  // eslint-disable-next-line no-restricted-syntax -- scheduled() has one parameter or none (D-26, D-129)
  async scheduled(controller, bindings) {
    await redeliver({ limit: 50 });
  },
};

// fetch() has one parameter with the name request. Thus the router gets only the request
// (D-26, D-129).
export const nameEntry = {
  // eslint-disable-next-line no-restricted-syntax -- fetch() has one parameter with the name request (D-26, D-129)
  fetch(req) {
    // eslint-disable-next-line no-restricted-syntax -- give only the request to the router (D-26, D-129)
    return router.fetch(req);
  },
  // eslint-disable-next-line no-restricted-syntax -- scheduled() has one parameter or none (D-26, D-129)
  async scheduled(...args) {
    await redeliver({ limit: 50 });
  },
};

// The Worker entry does not use the object arguments. In fetch(), this object contains the
// bindings (D-26, D-129).
export const argumentsEntry = {
  fetch(request) {
    // eslint-disable-next-line no-restricted-syntax -- the Worker entry does not use the object arguments (D-26, D-129)
    request.bindings = arguments[1];
    return router.fetch(request);
  },
};

// eslint-disable-next-line no-restricted-syntax -- use the router only in router.fetch(request) (D-26, D-129)
export const methodEntry = { fetch: router.fetch };

// eslint-disable-next-line no-restricted-syntax -- use the router only in router.fetch(request) (D-26, D-129)
export const spreadEntry = { ...router };

// eslint-disable-next-line no-restricted-syntax -- use the router only in router.fetch(request) (D-26, D-129)
router.all('*', () => null);

// The Worker entry uses no binding (D-26, D-129).
export function useBindings() {
  // eslint-disable-next-line no-restricted-syntax -- only a query handler and a projection use a read-model binding (D-21, D-23, D-124, D-129)
  const readModel = env.SELF_TEST_READ_MODEL;
  // eslint-disable-next-line no-restricted-syntax -- only durable-events uses the binding of the event store (D-54)
  const eventStore = env.SELF_TEST_EVENT_STORE;
  // eslint-disable-next-line no-restricted-syntax -- env only in the form env.NAME (D-26, D-129)
  return env;
}

// eslint-disable-next-line no-restricted-syntax -- no dynamic import() in src/ (D-129)
export const lazy = () => import('#/read-models/UsersReadModel.js');

// The sixth mistake of D-84 in a file of src/. The controller self-test file has the other five.
// eslint-disable-next-line no-restricted-syntax -- a subclass of EventStore (D-54)
export class Store extends EventStore {}
