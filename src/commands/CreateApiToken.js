// The command to set a new API token for a user. The controller made the token, and the message
// has only the hash of the token (D-137).
export default class CreateApiToken {
  /** @param {{ userUlid: string, tokenHash: string }} fields */
  constructor({ userUlid, tokenHash }) {
    this.userUlid = userUlid;
    this.tokenHash = tokenHash;
  }
}
