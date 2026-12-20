// The command to add a todo. The controller made the ULID of the todo (D-34) and validated the
// title (D-30). The authentication guard gave the ULID of the user (D-114).
export default class AddTodo {
  /** @param {{ todoUlid: string, userUlid: string, title: string }} fields */
  constructor({ todoUlid, userUlid, title }) {
    this.todoUlid = todoUlid;
    this.userUlid = userUlid;
    this.title = title;
  }
}
