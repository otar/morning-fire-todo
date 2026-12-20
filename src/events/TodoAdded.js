// A user added a todo. The class name is stored data. To rename the class, add the old name to
// `static formerNames` (D-50). The constructor has one parameter: an object with named fields (D-38).
export default class TodoAdded {
  /** @param {{ ownerUlid: string, title: string }} fields */
  constructor({ ownerUlid, title }) {
    this.ownerUlid = ownerUlid;
    this.title = title;
  }
}
