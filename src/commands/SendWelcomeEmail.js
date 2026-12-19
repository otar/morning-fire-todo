// The command to send the welcome email to a new user. WelcomeEmailReactor dispatches this
// command (D-57).
export default class SendWelcomeEmail {
  /** @param {{ userUlid: string, email: string, idempotencyKey: string }} fields */
  constructor({ userUlid, email, idempotencyKey }) {
    this.userUlid = userUlid;
    this.email = email;
    this.idempotencyKey = idempotencyKey;
  }
}
