import { Zeg } from '@otar/zeg';
import { testEvent } from 'durable-events';
import { describe, expect, it } from 'vitest';
import SendWelcomeEmail from '#/commands/SendWelcomeEmail.js';
import WelcomeEmailReactor from '#/consumers/reactors/WelcomeEmailReactor.js';
import UserRegistered from '#/events/UserRegistered.js';

describe('WelcomeEmailReactor', () => {
  it('dispatches SendWelcomeEmail with the event ULID as the idempotency key', async () => {
    // A fake handler puts each message into the array `sent`. This Zeg() call replaces the handlers
    // of src/index.js for the tests of this file (D-89).
    const sent = [];
    Zeg({
      commands: {
        './SendWelcomeEmail.js': { default: SendWelcomeEmail },
        './SendWelcomeEmailHandler.js': {
          default: class {
            handle(message) {
              sent.push(message);
            }
          },
        },
      },
    });
    const event = testEvent(new UserRegistered({ email: 'a@example.com' }));

    await new WelcomeEmailReactor().handle(event);

    expect(sent).toEqual([
      new SendWelcomeEmail({
        userUlid: event.meta.aggregateUlid,
        email: 'a@example.com',
        idempotencyKey: event.meta.eventUlid,
      }),
    ]);
  });
});
