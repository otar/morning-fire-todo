// The command to change the email address of a user. The controller validated the email address
// (D-30). The controller did not examine userUlid. load() refuses a value that is not a ULID
// (D-35).
export default class ChangeUserEmail {
  /** @param {{ userUlid: string, email: string }} fields */
  constructor({ userUlid, email }) {
    this.userUlid = userUlid;
    this.email = email;
  }
}
