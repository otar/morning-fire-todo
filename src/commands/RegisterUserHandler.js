// Adds the account to AuthStore. Then it starts a user, and calls register() and save() in one
// chain. The user records UserRegistered (D-22, D-142). The controller makes a new ULID for each
// request (D-34, D-36). The handler returns nothing (D-29).
//
// The account comes first, because the table accounts makes each email address unique. This is the
// reservation step for the email address (D-53, D-137). If save() fails after this step, the account
// stays, and the user can log in.
import { env } from 'cloudflare:workers';
import UserAggregateRoot from '#/aggregates/UserAggregateRoot.js';
import { hashPassword } from '#/lib/auth.js';
import { store } from '#/lib/durableObjects.js';

export default class RegisterUserHandler {
  /** @param {import('./RegisterUser.js').default} message */
  async handle({ userUlid, email, password }) {
    const added = await store(env.AUTH_STORE).addAccount({
      userUlid,
      email,
      passwordHash: await hashPassword(password),
    });
    if (!added) {
      throw Object.assign(new Error('An account with this email address exists already.'), {
        code: 'DOMAIN_RULE',
      });
    }
    await UserAggregateRoot.start(userUlid).register(email).save();
  }
}
