// The aggregate of an account: one user. Each method returns the aggregate. Thus the command
// handler calls the method and save() in one chain (D-52, D-142). The password hash is not in an
// event. AuthStore keeps it (D-137).
import { AggregateRoot } from 'durable-events';
import UserRegistered from '#/events/UserRegistered.js';

export default class UserAggregateRoot extends AggregateRoot {
  email = null;

  /** @returns {this} */
  register(email) {
    // The create flow uses start(). Thus the create flow does not get this error. A call of
    // register() on a registered user gets this error (D-52).
    if (this.email !== null) {
      throw Object.assign(new Error('The user exists already.'), { code: 'DOMAIN_RULE' });
    }
    return this.recordThat(new UserRegistered({ email }));
  }

  // This method is the only place that changes the state. It runs when the aggregate records an
  // event, and for each stored event when durable-events loads the aggregate. A switch on
  // `instanceof` gives each case the type of its event class.
  /** @param {import('durable-events').Recorded} event */
  applyEvents(event) {
    switch (true) {
      case event instanceof UserRegistered:
        this.email = event.email;
        break;
    }
  }
}
