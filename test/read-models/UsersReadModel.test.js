import { runInDurableObject } from 'cloudflare:test';
import { env } from 'cloudflare:workers';
import { ulid } from 'durable-events';
import { describe, expect, it } from 'vitest';

// Each test uses a new instance. Thus each test starts with an empty database.
const newReadModel = () => env.USERS_READ_MODEL.getByName(ulid());

// The names of all migrations in the constructor of UsersReadModel, in their order. A test cannot
// import the migrations of the constructor. When you add a migration, add its name at the end.
const migrationNames = ['create_users'];

describe('UsersReadModel', () => {
  it('runs all migrations in a new instance', async () => {
    const stub = newReadModel();

    const { tables, applied } = await runInDurableObject(stub, (instance, state) => ({
      tables: state.storage.sql
        .exec("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'users'")
        .toArray(),
      applied: state.storage.sql.exec('SELECT name FROM _migrations ORDER BY version').toArray(),
    }));

    expect(tables).toEqual([{ name: 'users' }]);
    expect(applied.map((row) => row.name)).toEqual(migrationNames);
  });

  it('returns null for an unknown user', async () => {
    expect(await newReadModel().getUser(ulid())).toBeNull();
  });

  it('keeps the row of the higher version', async () => {
    const stub = newReadModel();
    const userUlid = ulid();

    await stub.addUser({ ulid: userUlid, email: 'b@example.com', version: 2 });
    await stub.addUser({ ulid: userUlid, email: 'a@example.com', version: 1 });

    expect(await stub.getUser(userUlid)).toEqual({ ulid: userUlid, email: 'b@example.com' });
  });

  it('lists the users in pages, in ULID order', async () => {
    const stub = newReadModel();
    const ulids = [ulid(), ulid(), ulid()].sort();
    for (const userUlid of ulids) {
      await stub.addUser({ ulid: userUlid, email: `${userUlid}@example.com`, version: 1 });
    }

    const first = await stub.listUsers({ limit: 2 });
    const second = await stub.listUsers({ limit: 2, after: first.next });

    expect(first.users.map((user) => user.ulid)).toEqual(ulids.slice(0, 2));
    expect(first.next).toBe(ulids[1]);
    expect(second.users.map((user) => user.ulid)).toEqual(ulids.slice(2));
    expect(second.next).toBeNull();
  });
});
