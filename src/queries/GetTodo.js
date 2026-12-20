// The query to get one todo of a user from TodosReadModel.
export default class GetTodo {
  /** @param {{ todoUlid: string, userUlid: string }} fields */
  constructor({ todoUlid, userUlid }) {
    this.todoUlid = todoUlid;
    this.userUlid = userUlid;
  }
}
