// Adds the account to AuthStore, then starts a user, calls register(), and calls save(). The user
// records UserRegistered (D-22). The controller makes a new ULID for each request (D-34, D-36). The
// handler returns nothing (D-29).
//
// The account comes first, because the table accounts makes each email address unique. This is the
// reservation step for the email address (D-53, D-137). If save() fails after this step, the account
// stays, and the user can log in.
import { env } from 'cloudflare:workers';
import UserAggregateRoot from '#/aggregates/UserAggregateRoot.js';
import { hashPassword } from '#/lib/auth.js';

export default class RegisterUserHandler {
  /** @param {import('./RegisterUser.js').default} message */
  async handle({ userUlid, email, password }) {
    const added = await env.AUTH_STORE.getByName('global').addAccount({
      userUlid,
      email,
      passwordHash: await hashPassword(password),
    });
    if (!added) {
      throw Object.assign(new Error('An account with this email address exists already.'), {
        code: 'DOMAIN_RULE',
      });
    }
    const user = UserAggregateRoot.start(userUlid);
    user.register(email);
    await user.save();
  }
}
