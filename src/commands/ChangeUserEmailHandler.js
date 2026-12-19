// Loads a user, calls changeEmail(), and calls save(). The user records UserEmailChanged (D-22).
import UserAggregateRoot from '#/aggregates/UserAggregateRoot.js';

export default class ChangeUserEmailHandler {
  /** @param {import('./ChangeUserEmail.js').default} message */
  async handle({ userUlid, email }) {
    const user = await UserAggregateRoot.load(userUlid);
    user.changeEmail(email);
    await user.save();
  }
}
