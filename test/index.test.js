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
    const form = { email: 'a@example.com', password: 'correct horse' };
    const created = await exports.default.fetch('https://example.com/signup', {
      method: 'POST',
      body: new URLSearchParams(form),
      redirect: 'manual',
    });
    expect(created.status).toBe(202);
    expect(await created.text()).toContain('The change is stored. A later step failed.');
    expect((await stats()).stoppedDeliveries).toBe(1);
    // The projection ran before the reactor. Thus the read model has the user, and the account
    // page shows the email address (D-124).
    const loggedIn = await exports.default.fetch('https://example.com/login', {
      method: 'POST',
      body: new URLSearchParams(form),
      redirect: 'manual',
    });
    const cookie = loggedIn.headers.get('set-cookie').split(';')[0];
    const account = await exports.default.fetch('https://example.com/account', {
      headers: { cookie },
    });
    expect(await account.text()).toContain('<p>Email address: a@example.com</p>');

    failWelcomeEmail(false);
    await worker.scheduled();

    expect((await stats()).stoppedDeliveries).toBe(0);
  });
});
