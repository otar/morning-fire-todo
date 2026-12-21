// A self-test file of the layer rules (D-129). See test/lint-fixtures/src/aggregates/.
// eslint-disable-next-line no-restricted-imports -- the stub helpers have no bindings (D-129, D-143)
import { env } from 'cloudflare:workers';
// eslint-disable-next-line no-restricted-imports -- the stub helpers import no file of src/ (D-129, D-143)
import GetUser from '#/queries/GetUser.js';

// Only the stub helpers call getByName(). These lines are correct (D-62, D-143).
export function readModel(namespace, name = 'global') {
  return namespace.getByName(name);
}

export function store(namespace, name = 'global') {
  return namespace.getByName(name);
}

export function selfTestReadModel() {
  // eslint-disable-next-line no-restricted-syntax -- no read-model binding in a helper (D-21, D-23, D-124, D-129)
  return env.SELF_TEST_READ_MODEL;
}

export function allBindings() {
  // eslint-disable-next-line no-restricted-syntax -- env only in the form env.NAME (D-26, D-129)
  return env;
}
