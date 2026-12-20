// The command to mark a done todo as not done. The controller did not examine todoUlid. load() refuses a value
// that is not a ULID (D-35).
export default class ReopenTodo {
  /** @param {{ todoUlid: string, userUlid: string }} fields */
  constructor({ todoUlid, userUlid }) {
    this.todoUlid = todoUlid;
    this.userUlid = userUlid;
  }
}
