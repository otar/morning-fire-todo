// The command to log out: it deletes the session of the request (D-137).
export default class EndSession {
  /** @param {{ tokenHash: string }} fields */
  constructor({ tokenHash }) {
    this.tokenHash = tokenHash;
  }
}
