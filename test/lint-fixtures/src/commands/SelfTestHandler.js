// A self-test file of the layer rules (D-129). See test/lint-fixtures/src/aggregates/.
import { env } from 'cloudflare:workers';
import { ConcurrencyError } from 'durable-events';
import UserAggregateRoot from '#/aggregates/UserAggregateRoot.js';
import { hashPassword } from '#/lib/auth.js';
import { readModel } from '#/lib/durableObjects.js';
// eslint-disable-next-line no-restricted-imports -- from src/lib/, a command handler imports only auth.js and the stub helpers (D-129, D-139, T-02)
import { html } from '#/lib/html.js';
// eslint-disable-next-line no-restricted-imports -- a handler dispatches no command (D-25)
import { command } from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- a handler dispatches no query (D-25)
import { query } from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- only env comes from cloudflare:workers (D-129)
import { exports } from 'cloudflare:workers';
// eslint-disable-next-line no-restricted-imports -- a handler imports only env from cloudflare:workers (D-129)
import { waitUntil } from 'cloudflare:workers';
// eslint-disable-next-line no-restricted-imports -- no file imports a handler (D-25), and the row does not permit this path (D-129)
import OtherHandler from './OtherHandler.js';
// eslint-disable-next-line no-restricted-imports -- no file imports a handler (D-25), and the row does not permit #/queries/ (D-129)
import GetUserHandler from '#/queries/GetUserHandler.js';
// eslint-disable-next-line no-restricted-imports -- a command handler imports no event (D-129)
import UserRegistered from '#/events/UserRegistered.js';
// eslint-disable-next-line no-restricted-imports -- zod is only for the controllers (D-30)
import { z } from 'zod';
// eslint-disable-next-line no-restricted-imports -- a command handler imports no read-model class (D-129)
import { UsersReadModel } from '#/read-models/UsersReadModel.js';
// eslint-disable-next-line no-restricted-imports -- only ConcurrencyError comes from durable-events (D-129)
import { ulid } from 'durable-events';
// eslint-disable-next-line no-restricted-imports -- a command handler imports no controller (D-129)
import { getUserController } from '#/http/controllers/api/users.js';
// eslint-disable-next-line no-restricted-imports -- the table does not name this package (D-129)
import { Resend } from 'resend';
// eslint-disable-next-line no-restricted-syntax -- a command handler imports one aggregate (D-22)
import OtherAggregateRoot from '#/aggregates/OtherAggregateRoot.js';

export default class SelfTestHandler {
  /** @param {{ userUlid: string, email: string }} message */
  async handle({ userUlid, email }) {
    // A command handler can use catch() with a function (D-22). This form is correct.
    const user = await UserAggregateRoot.load(userUlid).catch((error) => {
      if (error.code === 'AGGREGATE_TYPE_MISMATCH') {
        return null;
      }
      throw error;
    });
    // A command handler can use each binding except a read-model binding and the binding of the
    // event store. It can also call fetch() (D-129). These two lines are correct.
    const session = await env.SESSIONS.get(userUlid);
    await fetch('https://example.com/sessions', { method: 'POST', body: session });
    // eslint-disable-next-line no-restricted-syntax -- no read-model binding in a command handler (D-21, D-23, D-124, D-129)
    const taken = await readModel(env.SELF_TEST_READ_MODEL).isEmailTaken(email);
    // eslint-disable-next-line no-restricted-syntax -- only durable-events uses the binding of the event store (D-54)
    const eventStore = env.SELF_TEST_EVENT_STORE;
    // eslint-disable-next-line no-restricted-syntax -- env only in the form env.NAME (D-26, D-129)
    user.changeEmail(email, taken, env);
    // eslint-disable-next-line no-restricted-syntax -- env only in the form env.NAME (D-26, D-129)
    const options = { bindings: env };
    // eslint-disable-next-line no-restricted-syntax -- env.valueOf() returns the object with all bindings (D-26, D-129)
    const all = env.valueOf();
    try {
      await user.save();
    } catch (error) {
      if (error instanceof ConcurrencyError) {
        return;
      }
      throw error;
    }
  }

  async lazy() {
    // eslint-disable-next-line no-restricted-syntax -- no dynamic import() in src/ (D-129)
    await import('#/aggregates/UserAggregateRoot.js');
    // eslint-disable-next-line no-restricted-syntax -- import.meta.glob is only for the Worker entry (D-123, D-129)
    return import.meta.glob('#/aggregates/*.js', { eager: true });
  }
}
