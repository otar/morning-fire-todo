// The command to change the title of a todo. The controller validated the title (D-30). The
// controller did not examine todoUlid. load() refuses a value that is not a ULID (D-35).
export default class RenameTodo {
  /** @param {{ todoUlid: string, userUlid: string, title: string }} fields */
  constructor({ todoUlid, userUlid, title }) {
    this.todoUlid = todoUlid;
    this.userUlid = userUlid;
    this.title = title;
  }
}
