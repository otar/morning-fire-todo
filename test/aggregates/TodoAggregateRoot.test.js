import { ulid } from 'durable-events';
import { describe, expect, it } from 'vitest';
import TodoAggregateRoot from '#/aggregates/TodoAggregateRoot.js';
import TodoAdded from '#/events/TodoAdded.js';
import TodoCompleted from '#/events/TodoCompleted.js';
import TodoDeleted from '#/events/TodoDeleted.js';
import TodoRenamed from '#/events/TodoRenamed.js';
import TodoReopened from '#/events/TodoReopened.js';

const owner = ulid();

// Returns a todo of `owner` with the events of `later` after TodoAdded.
function storedTodo(...later) {
  return TodoAggregateRoot.fromHistory(ulid(), [
    new TodoAdded({ ownerUlid: owner, title: 'Buy milk' }),
    ...later,
  ]);
}

// Each test has three parts: the earlier events, a call of an aggregate method, and the expected
// events or the expected error (D-86).
describe('TodoAggregateRoot', () => {
  it('records TodoAdded for a new todo', () => {
    const todo = TodoAggregateRoot.fromHistory(ulid(), []);

    expect(todo.add(owner, 'Buy milk')).toBe(todo);

    expect(todo.unsavedEvents).toHaveLength(1);
    expect(todo.unsavedEvents[0]).toBeInstanceOf(TodoAdded);
    expect(todo.ownerUlid).toBe(owner);
    expect(todo.title).toBe('Buy milk');
    expect(todo.done).toBe(false);
  });

  it('refuses to add a todo that exists', () => {
    const todo = storedTodo();

    expect(() => todo.add(owner, 'Buy bread')).toThrow(
      expect.objectContaining({ code: 'DOMAIN_RULE' }),
    );
  });

  it('records TodoRenamed for a new title, and nothing for the same title', () => {
    const renamed = storedTodo();
    const same = storedTodo();

    // Each method returns the aggregate, also if it records nothing. The handler chains save()
    // after the method (D-142).
    expect(renamed.rename(owner, 'Buy bread')).toBe(renamed);
    expect(same.rename(owner, 'Buy milk')).toBe(same);

    expect(renamed.unsavedEvents).toHaveLength(1);
    expect(renamed.unsavedEvents[0]).toBeInstanceOf(TodoRenamed);
    expect(renamed.title).toBe('Buy bread');
    expect(same.unsavedEvents).toEqual([]);
  });

  it('records TodoCompleted for an open todo, and nothing for a done todo', () => {
    const open = storedTodo();
    const done = storedTodo(new TodoCompleted());

    expect(open.complete(owner)).toBe(open);
    expect(done.complete(owner)).toBe(done);

    expect(open.unsavedEvents).toHaveLength(1);
    expect(open.unsavedEvents[0]).toBeInstanceOf(TodoCompleted);
    expect(open.done).toBe(true);
    expect(done.unsavedEvents).toEqual([]);
  });

  it('records TodoReopened for a done todo, and nothing for an open todo', () => {
    const done = storedTodo(new TodoCompleted());
    const open = storedTodo(new TodoCompleted(), new TodoReopened());

    expect(done.reopen(owner)).toBe(done);
    expect(open.reopen(owner)).toBe(open);

    expect(done.unsavedEvents).toHaveLength(1);
    expect(done.unsavedEvents[0]).toBeInstanceOf(TodoReopened);
    expect(done.done).toBe(false);
    expect(open.unsavedEvents).toEqual([]);
  });

  it('records TodoDeleted', () => {
    const todo = storedTodo();

    expect(todo.delete(owner)).toBe(todo);

    expect(todo.unsavedEvents).toHaveLength(1);
    expect(todo.unsavedEvents[0]).toBeInstanceOf(TodoDeleted);
    expect(todo.deleted).toBe(true);
  });

  // For a user that is not the owner, and after the delete, the todo does not exist.
  it.each(
    /** @type {const} */ ([
      ['an unknown todo', () => TodoAggregateRoot.fromHistory(ulid(), []), owner],
      ['the todo of another user', () => storedTodo(), ulid()],
      ['a deleted todo', () => storedTodo(new TodoDeleted()), owner],
    ]),
  )('refuses each change of %s', (_name, makeTodo, userUlid) => {
    for (const change of [
      (todo) => todo.rename(userUlid, 'Buy bread'),
      (todo) => todo.complete(userUlid),
      (todo) => todo.reopen(userUlid),
      (todo) => todo.delete(userUlid),
    ]) {
      const todo = makeTodo();
      expect(() => change(todo)).toThrow(expect.objectContaining({ code: 'NOT_FOUND' }));
      expect(todo.unsavedEvents).toEqual([]);
    }
  });
});
