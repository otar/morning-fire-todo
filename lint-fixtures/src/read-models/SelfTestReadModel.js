// A self-test file of the layer rules (D-129). See lint-fixtures/src/aggregates/.
import { DurableObject } from 'cloudflare:workers';
import { runMigrations } from 'durable-migrations';
// eslint-disable-next-line no-restricted-imports -- a Durable Object class dispatches no command (D-25)
import { command } from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- a Durable Object class dispatches no query (D-25)
import { query } from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- only DurableObject comes from cloudflare:workers (D-129)
import { waitUntil } from 'cloudflare:workers';
// eslint-disable-next-line no-restricted-imports -- a read-model class does not import env (D-129)
import { env } from 'cloudflare:workers';
// eslint-disable-next-line no-restricted-imports -- a read-model class imports no event (D-129)
import UserRegistered from '#/events/UserRegistered.js';
// eslint-disable-next-line no-restricted-imports -- a read-model class imports no second read-model class (D-129)
import { OtherReadModel } from './OtherReadModel.js';

export class SelfTestReadModel extends DurableObject {
  // The constructor gives env only to super() (D-25, D-129). This form is correct.
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      runMigrations(ctx.storage, { create_x: 'CREATE TABLE x (ulid TEXT PRIMARY KEY);' });
    });
  }

  other() {
    // eslint-disable-next-line no-restricted-syntax -- a read-model class uses no binding (D-25)
    return this.env.OTHER_READ_MODEL.getByName('global');
  }

  loopback() {
    // eslint-disable-next-line no-restricted-syntax -- a read-model class does not use ctx.exports (D-25, D-129)
    return this.ctx.exports.default;
  }

  ownerFromContext() {
    // eslint-disable-next-line no-restricted-syntax -- a read-model class does not use ctx.exports (D-25, D-129)
    const { exports } = this.ctx;
    return exports.UsersReadModel;
  }

  nestedContext() {
    const {
      // eslint-disable-next-line no-restricted-syntax -- a read-model class does not use ctx.exports (D-25, D-129)
      ctx: { exports },
    } = this;
    return exports;
  }

  // A column can have the name env or exports. This form is correct (D-25, D-129).
  label(row) {
    return { ulid: row.ulid, env: row.env, exports: row.exports };
  }

  bindings() {
    // eslint-disable-next-line no-restricted-syntax -- a read-model class gives env only to super() (D-25, D-129)
    const { env: bindings } = this;
    return bindings;
  }

  async lazy() {
    // eslint-disable-next-line no-restricted-syntax -- no dynamic import() in src/ (D-129)
    await import('#/read-models/OtherReadModel.js');
    // eslint-disable-next-line no-restricted-syntax -- import.meta.glob is only for the Worker entry (D-123, D-129)
    return import.meta.glob('#/read-models/*.js', { eager: true });
  }
}

export class CacheReadModel extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // eslint-disable-next-line no-restricted-syntax -- a read-model class uses no binding (D-25)
    this.cache = env.CACHE;
    // eslint-disable-next-line no-restricted-syntax -- a read-model class gives env only to super() (D-25, D-129)
    this.bindings = env;
    // eslint-disable-next-line no-restricted-syntax -- a read-model class gives env only to super() (D-25, D-129)
    const { SESSIONS } = env;
    // eslint-disable-next-line no-restricted-syntax -- a read-model class gives env only to super() (D-25, D-129)
    this.frozen = Object.freeze(env);
    // eslint-disable-next-line no-restricted-syntax -- a read-model class does not use ctx.exports (D-25, D-129)
    this.loopback = ctx.exports;
    // eslint-disable-next-line no-restricted-syntax -- a read-model class does not use ctx.exports (D-25, D-129)
    const { exports } = ctx;
    // eslint-disable-next-line no-restricted-syntax -- a read-model class does not use the object arguments (D-25, D-129)
    this.all = arguments[1];
  }
}

// A read-model file contains only the read-model class. For other code, use a function in the
// same file (D-129).
class UserRow {
  // eslint-disable-next-line no-restricted-syntax -- a read-model file contains only the read-model class (D-25, D-129)
  constructor(row) {
    this.ulid = row.ulid;
  }
}

// The constructor of a read-model class has the parameters ctx and env (D-25, D-129).
export class ExtraReadModel extends DurableObject {
  // eslint-disable-next-line no-restricted-syntax -- the constructor has the parameters ctx and env (D-25, D-129)
  constructor(ctx, env, extra) {
    super(ctx, env);
  }
}

export class StateReadModel extends DurableObject {
  // eslint-disable-next-line no-restricted-syntax -- the constructor has the parameters ctx and env (D-25, D-129)
  constructor(state, env) {
    super(state, env);
  }
}

export class BindingsReadModel extends DurableObject {
  // eslint-disable-next-line no-restricted-syntax -- the constructor has the parameters ctx and env (D-25, D-129)
  constructor(ctx, bindings) {
    super(ctx, bindings);
    this.users = bindings.USERS_READ_MODEL;
  }
}
