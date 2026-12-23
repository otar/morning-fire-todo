// A self-test file of the layer rules (D-129). See test/lint-fixtures/src/aggregates/.
import { env } from 'cloudflare:workers';
// eslint-disable-next-line no-restricted-imports -- the stub helpers import no file of src/ (D-129, D-139)
import GetUser from '#/queries/GetUser.js';

// The table NAMES uses the binding of a read model and the binding of a store. These lines are
// correct (D-139).
const NAMES = new Map([
  [env.SELF_TEST_READ_MODEL, ({ ownerUlid }) => ownerUlid],
  [env.SELF_TEST_STORE, ({ userUlid }) => userUlid],
]);

// Only the stub helpers call getByName(). These lines are correct (D-62, D-139).
export function readModel(namespace, key) {
  return namespace.getByName(NAMES.get(namespace)(key));
}

export function store(namespace, key) {
  return namespace.getByName(NAMES.get(namespace)(key));
}

export function selfTestEventStore() {
  // eslint-disable-next-line no-restricted-syntax -- only durable-events uses the binding of the event store (D-54)
  return env.SELF_TEST_EVENT_STORE;
}

export function allBindings() {
  // eslint-disable-next-line no-restricted-syntax -- env only in the form env.NAME (D-26, D-129)
  return env;
}
