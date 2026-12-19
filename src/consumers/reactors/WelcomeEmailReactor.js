// Dispatches SendWelcomeEmail for each new user (D-57). The consumer waits for the command. Thus
// the delivery gets the error if the command fails (D-59).
import { command } from '@otar/zeg';
import { EventConsumer } from 'durable-events';
import SendWelcomeEmail from '#/commands/SendWelcomeEmail.js';
import UserRegistered from '#/events/UserRegistered.js';

export default class WelcomeEmailReactor extends EventConsumer {
  // replay() does not run this consumer, because a replay must not send the emails again.
  static replay = false;

  /** @param {import('durable-events').Recorded} event */
  async handle(event) {
    if (!(event instanceof UserRegistered)) {
      return;
    }
    await command(
      new SendWelcomeEmail({
        userUlid: event.meta.aggregateUlid,
        email: event.email,
        idempotencyKey: event.meta.eventUlid,
      }),
    );
  }
}
