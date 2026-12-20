// The command to log in: it makes a session for an email address and a password. The controller
// made the session token, and the message has only the hash of the token (D-137).
export default class StartSession {
  /** @param {{ email: string, password: string, tokenHash: string }} fields */
  constructor({ email, password, tokenHash }) {
    this.email = email;
    this.password = password;
    this.tokenHash = tokenHash;
  }
}
