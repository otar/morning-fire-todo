// The command to delete a todo. The controller did not examine todoUlid. load() refuses a value
// that is not a ULID (D-35).
export default class DeleteTodo {
  /** @param {{ todoUlid: string, userUlid: string }} fields */
  constructor({ todoUlid, userUlid }) {
    this.todoUlid = todoUlid;
    this.userUlid = userUlid;
  }
}
