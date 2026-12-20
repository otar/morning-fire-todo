// A user changed the title of a todo. The class name is stored data. To rename the class, add the
// old name to `static formerNames` (D-50).
export default class TodoRenamed {
  /** @param {{ title: string }} fields */
  constructor({ title }) {
    this.title = title;
  }
}
