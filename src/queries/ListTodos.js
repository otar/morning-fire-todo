// The query to get one page of the todos of a user from TodosReadModel, in ULID order (D-46).
export default class ListTodos {
  /** @param {{ userUlid: string, limit: number, after?: string }} fields */
  constructor({ userUlid, limit, after }) {
    this.userUlid = userUlid;
    this.limit = limit;
    this.after = after;
  }
}
