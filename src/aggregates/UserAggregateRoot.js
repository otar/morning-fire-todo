// The example aggregate: one user. Each method returns nothing. The command handler calls save()
// after the method (D-52).
import { AggregateRoot } from 'durable-events';
import UserEmailChanged from '#/events/UserEmailChanged.js';
import UserRegistered from '#/events/UserRegistered.js';

export default class UserAggregateRoot extends AggregateRoot {
  email = null;

  register(email) {
    // The create flow uses start(). Thus the create flow does not get this error. A call of
    // register() on a registered user gets this error (D-52).
    if (this.email !== null) {
      throw Object.assign(new Error('The user exists already.'), { code: 'DOMAIN_RULE' });
    }
    this.recordThat(new UserRegistered({ email }));
  }

  changeEmail(email) {
    // The getter `version` of AggregateRoot is 0 if the event store has no events for this ULID.
    if (this.version === 0) {
      throw Object.assign(new Error('The user does not exist.'), { code: 'NOT_FOUND' });
    }
    // The same email address: the method records nothing. Then save() stores no event, and the
    // consumers do not run (D-52).
    if (email === this.email) {
      return;
    }
    this.recordThat(new UserEmailChanged({ email }));
  }

  // This method is the only place that changes the state. It runs when the aggregate records an
  // event, and for each stored event when durable-events loads the aggregate. A switch on
  // `instanceof` gives each case the type of its event class.
  /** @param {import('durable-events').Recorded} event */
  applyEvents(event) {
    switch (true) {
      case event instanceof UserRegistered:
      case event instanceof UserEmailChanged:
        this.email = event.email;
        break;
    }
  }
}
