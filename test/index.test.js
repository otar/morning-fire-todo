import { Zeg } from '@otar/zeg';
import { exports } from 'cloudflare:workers';
import { stats } from 'durable-events';
import { describe, expect, it } from 'vitest';
import { background } from '#/middleware/background.js';
import { logDispatch } from '#/middleware/logDispatch.js';
import { traceDispatch } from '#/middleware/traceDispatch.js';

// These globs read the same files as the globs of src/index.js. A test replaces one handler and
// keeps all other files. Each Zeg() call replaces all middleware functions. Thus the test gives
// the three middleware functions of src/index.js again (D-89). The glob patterns stay relative.
// They do not use the import aliases.
const commands = import.meta.glob('../src/commands/*.js', { eager: true });
const queries = import.meta.glob('../src/queries/*.js', { eager: true });

function failWelcomeEmail(fail) {
  class FailingHandler {
    handle() {
      throw new Error('The email service is not available.');
    }
  }
  Zeg({
    commands: fail
      ? { ...commands, '../src/commands/SendWelcomeEmailHandler.js': { default: FailingHandler } }
      : commands,
    queries,
    middleware: [logDispatch, background, traceDispatch],
  });
}

// The type of exports.default has no method scheduled(). The JSDoc cast adds this method. Then the
// type check passes (D-86). The test does not import src/index.js.
const worker = /** @type {{ scheduled(): Promise<unknown> }} */ (
  /** @type {unknown} */ (exports.default)
);

describe('the Worker entry', () => {
  it('returns status 202 after a consumer error, and the cron trigger delivers the events again', async () => {
    failWelcomeEmail(true);
    const created = await exports.default.fetch('https://example.com/api/users', {
      method: 'POST',
      body: JSON.stringify({ email: 'a@example.com' }),
    });
    expect(created.status).toBe(202);
    expect((await stats()).stoppedDeliveries).toBe(1);
    // The option catch of the API router gives the ULID of the new user (D-44). The projection ran
    // before the reactor. Thus the read model has the user (D-124).
    const { ulid: userUlid } = await created.json();
    const read = await exports.default.fetch(`https://example.com/api/users/${userUlid}`);
    expect(await read.json()).toMatchObject({ ulid: userUlid, email: 'a@example.com' });

    failWelcomeEmail(false);
    await worker.scheduled();

    expect((await stats()).stoppedDeliveries).toBe(0);
  });
});
