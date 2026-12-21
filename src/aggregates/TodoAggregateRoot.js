// The aggregate of one todo (D-140). Each method returns the aggregate. Thus the command handler
// calls the method and save() in one chain (D-52, D-142). Only the owner can change a todo. For
// each other user, and after the delete, the todo does not exist. Thus a user cannot find the todos
// of another user.
import { AggregateRoot } from 'durable-events';
import TodoAdded from '#/events/TodoAdded.js';
import TodoCompleted from '#/events/TodoCompleted.js';
import TodoDeleted from '#/events/TodoDeleted.js';
import TodoRenamed from '#/events/TodoRenamed.js';
import TodoReopened from '#/events/TodoReopened.js';

// Throws an Error with the code NOT_FOUND if the user cannot change the todo (D-41, D-52). The getter
// `version` of AggregateRoot is 0 if the event store has no events for this ULID.
function requireOwner(todo, userUlid) {
  if (todo.version === 0 || todo.deleted || todo.ownerUlid !== userUlid) {
    throw Object.assign(new Error('The todo does not exist.'), { code: 'NOT_FOUND' });
  }
}

export default class TodoAggregateRoot extends AggregateRoot {
  ownerUlid = null;
  title = null;
  done = false;
  deleted = false;

  /** @returns {this} */
  add(ownerUlid, title) {
    // The create flow uses start(). Thus the create flow does not get this error (D-52).
    if (this.ownerUlid !== null) {
      throw Object.assign(new Error('The todo exists already.'), { code: 'DOMAIN_RULE' });
    }
    return this.recordThat(new TodoAdded({ ownerUlid, title }));
  }

  /** @returns {this} */
  rename(userUlid, title) {
    requireOwner(this, userUlid);
    // The same title: the method records nothing, and it returns the aggregate (D-52, D-142).
    if (title === this.title) {
      return this;
    }
    return this.recordThat(new TodoRenamed({ title }));
  }

  /** @returns {this} */
  complete(userUlid) {
    requireOwner(this, userUlid);
    if (this.done) {
      return this;
    }
    return this.recordThat(new TodoCompleted());
  }

  /** @returns {this} */
  reopen(userUlid) {
    requireOwner(this, userUlid);
    if (!this.done) {
      return this;
    }
    return this.recordThat(new TodoReopened());
  }

  /** @returns {this} */
  delete(userUlid) {
    requireOwner(this, userUlid);
    return this.recordThat(new TodoDeleted());
  }

  // This method is the only place that changes the state (D-125).
  /** @param {import('durable-events').Recorded} event */
  applyEvents(event) {
    switch (true) {
      case event instanceof TodoAdded:
        this.ownerUlid = event.ownerUlid;
        this.title = event.title;
        break;
      case event instanceof TodoRenamed:
        this.title = event.title;
        break;
      case event instanceof TodoCompleted:
        this.done = true;
        break;
      case event instanceof TodoReopened:
        this.done = false;
        break;
      case event instanceof TodoDeleted:
        this.deleted = true;
        break;
    }
  }
}
