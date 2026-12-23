// The command to log out: it deletes the session of the request (T-02).
export default class EndSession {
  /** @param {{ tokenHash: string }} fields */
  constructor({ tokenHash }) {
    this.tokenHash = tokenHash;
  }
}
