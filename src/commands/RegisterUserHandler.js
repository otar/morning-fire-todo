// Starts a user, calls register(), and calls save(). The user records UserRegistered (D-22). The
// controller makes a new ULID for each request (D-34, D-36). The handler returns nothing (D-29).
import UserAggregateRoot from '#/aggregates/UserAggregateRoot.js';

export default class RegisterUserHandler {
  /** @param {import('./RegisterUser.js').default} message */
  async handle({ userUlid, email }) {
    const user = UserAggregateRoot.start(userUlid);
    user.register(email);
    await user.save();
  }
}
