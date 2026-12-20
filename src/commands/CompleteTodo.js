// The command to mark a todo as done. The controller did not examine todoUlid. load() refuses a value
// that is not a ULID (D-35).
export default class CompleteTodo {
  /** @param {{ todoUlid: string, userUlid: string }} fields */
  constructor({ todoUlid, userUlid }) {
    this.todoUlid = todoUlid;
    this.userUlid = userUlid;
  }
}
