import { runInDurableObject } from 'cloudflare:test';
import { env } from 'cloudflare:workers';
import { ulid } from 'durable-events';
import { describe, expect, it } from 'vitest';

// Each test uses a new instance. Thus each test starts with an empty database.
const newReadModel = () => env.TODOS_READ_MODEL.getByName(ulid());

// The names of all migrations in the constructor of TodosReadModel, in their order. A test cannot
// import the migrations of the constructor. When you add a migration, add its name at the end.
const migrationNames = ['create_todos'];

describe('TodosReadModel', () => {
  it('runs all migrations in a new instance', async () => {
    const stub = newReadModel();

    const { tables, applied } = await runInDurableObject(stub, (instance, state) => ({
      tables: state.storage.sql
        .exec("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'todos'")
        .toArray(),
      applied: state.storage.sql.exec('SELECT name FROM _migrations ORDER BY version').toArray(),
    }));

    expect(tables).toEqual([{ name: 'todos' }]);
    expect(applied.map((row) => row.name)).toEqual(migrationNames);
  });

  it('returns null for an unknown todo, and for the todo of another owner', async () => {
    const stub = newReadModel();
    const todoUlid = ulid();
    await stub.addTodo({ ulid: todoUlid, ownerUlid: 'A', title: 'Buy milk', version: 1 });

    expect(await stub.getTodo({ ulid: ulid(), ownerUlid: 'A' })).toBeNull();
    expect(await stub.getTodo({ ulid: todoUlid, ownerUlid: 'B' })).toBeNull();
    expect(await stub.getTodo({ ulid: todoUlid, ownerUlid: 'A' })).toEqual({
      ulid: todoUlid,
      title: 'Buy milk',
      done: false,
    });
  });

  it('keeps the row of the higher version in addTodo', async () => {
    const stub = newReadModel();
    const todoUlid = ulid();

    await stub.addTodo({ ulid: todoUlid, ownerUlid: 'A', title: 'Buy milk', version: 1 });
    await stub.putTodoTitle({ ulid: todoUlid, title: 'Buy bread', version: 2 });
    await stub.addTodo({ ulid: todoUlid, ownerUlid: 'A', title: 'Buy milk', version: 1 });

    expect(await stub.getTodo({ ulid: todoUlid, ownerUlid: 'A' })).toMatchObject({
      title: 'Buy bread',
    });
  });

  it('writes the title only for a higher version', async () => {
    const stub = newReadModel();
    const todoUlid = ulid();
    await stub.addTodo({ ulid: todoUlid, ownerUlid: 'A', title: 'Buy milk', version: 1 });

    await stub.putTodoTitle({ ulid: todoUlid, title: 'Buy bread', version: 3 });
    await stub.putTodoTitle({ ulid: todoUlid, title: 'Buy tea', version: 2 });

    expect(await stub.getTodo({ ulid: todoUlid, ownerUlid: 'A' })).toMatchObject({
      title: 'Buy bread',
    });
  });

  it('writes the state done only for a higher version', async () => {
    const stub = newReadModel();
    const todoUlid = ulid();
    await stub.addTodo({ ulid: todoUlid, ownerUlid: 'A', title: 'Buy milk', version: 1 });

    await stub.putTodoDone({ ulid: todoUlid, done: true, version: 3 });
    await stub.putTodoDone({ ulid: todoUlid, done: false, version: 2 });

    expect(await stub.getTodo({ ulid: todoUlid, ownerUlid: 'A' })).toMatchObject({ done: true });
  });

  it('hides a deleted todo, and an older event after the delete changes nothing', async () => {
    const stub = newReadModel();
    const todoUlid = ulid();
    await stub.addTodo({ ulid: todoUlid, ownerUlid: 'A', title: 'Buy milk', version: 1 });

    await stub.markTodoDeleted({ ulid: todoUlid, version: 3 });
    await stub.putTodoTitle({ ulid: todoUlid, title: 'Buy bread', version: 2 });
    await stub.addTodo({ ulid: todoUlid, ownerUlid: 'A', title: 'Buy milk', version: 1 });

    expect(await stub.getTodo({ ulid: todoUlid, ownerUlid: 'A' })).toBeNull();
    expect(await stub.listTodos({ ownerUlid: 'A', limit: 20 })).toEqual({ todos: [], next: null });
  });

  it('lists the todos of one owner in pages, in ULID order', async () => {
    const stub = newReadModel();
    const ulids = [ulid(), ulid(), ulid()].sort();
    for (const todoUlid of ulids) {
      await stub.addTodo({ ulid: todoUlid, ownerUlid: 'A', title: todoUlid, version: 1 });
    }
    await stub.addTodo({ ulid: ulid(), ownerUlid: 'B', title: 'Other', version: 1 });

    const first = await stub.listTodos({ ownerUlid: 'A', limit: 2 });
    const second = await stub.listTodos({ ownerUlid: 'A', limit: 2, after: first.next });

    expect(first.todos.map((todo) => todo.ulid)).toEqual(ulids.slice(0, 2));
    expect(first.todos[0]).toEqual({ ulid: ulids[0], title: ulids[0], done: false });
    expect(first.next).toBe(ulids[1]);
    expect(second.todos.map((todo) => todo.ulid)).toEqual(ulids.slice(2));
    expect(second.next).toBeNull();
  });
});
