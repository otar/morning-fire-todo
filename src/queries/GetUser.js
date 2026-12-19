// The query to get one user from UsersReadModel.
export default class GetUser {
  /** @param {{ userUlid: string }} fields */
  constructor({ userUlid }) {
    this.userUlid = userUlid;
  }
}
