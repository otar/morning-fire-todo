// A self-test file of the layer rules (D-129). See test/lint-fixtures/src/aggregates/.
import { DurableObject } from 'cloudflare:workers';
import { runMigrations } from 'durable-migrations';
// eslint-disable-next-line no-restricted-imports -- a Durable Object class dispatches no command (D-25)
import { command } from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- a store does not import env (D-129, D-137)
import { env } from 'cloudflare:workers';
// eslint-disable-next-line no-restricted-imports -- a store imports no helper (D-129, D-137)
import { readModel } from '#/lib/durableObjects.js';
// eslint-disable-next-line no-restricted-imports -- a store imports no event (D-129, D-137)
import UserRegistered from '#/events/UserRegistered.js';

export class SelfTestStore extends DurableObject {
  // The constructor gives env only to super() (D-25, D-129). This form is correct.
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      runMigrations(ctx.storage, { create_x: 'CREATE TABLE x (ulid TEXT PRIMARY KEY);' });
    });
  }

  other() {
    // eslint-disable-next-line no-restricted-syntax -- a store uses no binding (D-25, D-137)
    return this.env.SELF_TEST_READ_MODEL;
  }

  loopback() {
    // eslint-disable-next-line no-restricted-syntax -- a store does not use ctx.exports (D-25, D-129)
    return this.ctx.exports.default;
  }

  stub(namespace) {
    // eslint-disable-next-line no-restricted-syntax -- only the helpers of src/lib/durableObjects.js call getByName() (D-62, D-139)
    return namespace.getByName('global');
  }
}

export class ExtraStore extends DurableObject {
  // eslint-disable-next-line no-restricted-syntax -- the constructor has the parameters ctx and env (D-25, D-129)
  constructor(ctx, env, extra) {
    super(ctx, env);
  }
}
