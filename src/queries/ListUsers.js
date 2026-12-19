// The query to get one page of users from UsersReadModel, in ULID order (D-46).
export default class ListUsers {
  /** @param {{ limit: number, after?: string }} fields */
  constructor({ limit, after }) {
    this.limit = limit;
    this.after = after;
  }
}
