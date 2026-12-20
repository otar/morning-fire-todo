// The command to register a new user. The controller validated the fields (D-30). The handler
// hashes the password. The password is not in an event (D-137).
export default class RegisterUser {
  /** @param {{ userUlid: string, email: string, password: string }} fields */
  constructor({ userUlid, email, password }) {
    this.userUlid = userUlid;
    this.email = email;
    this.password = password;
  }
}
