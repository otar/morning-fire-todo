// The command to delete the API token of a user (D-137).
export default class RevokeApiToken {
  /** @param {{ userUlid: string }} fields */
  constructor({ userUlid }) {
    this.userUlid = userUlid;
  }
}
