import { runInDurableObject } from 'cloudflare:test';
import { env } from 'cloudflare:workers';
import { ulid } from 'durable-events';
import { describe, expect, it } from 'vitest';

// Each test uses a new instance. Thus each test starts with an empty database.
const newStore = () => env.AUTH_STORE.getByName(ulid());

// The names of all migrations in the constructor of AuthStore, in their order. A test cannot import
// the migrations of the constructor. When you add a migration, add its name at the end.
const migrationNames = ['create_accounts', 'create_sessions', 'create_api_tokens'];

// Adds an account with the email address a@example.com, and returns the ULID of its user.
async function addAccount(store) {
  const userUlid = ulid();
  await store.addAccount({ userUlid, email: 'a@example.com', passwordHash: 'hash' });
  return userUlid;
}

describe('AuthStore', () => {
  it('runs all migrations in a new instance', async () => {
    const stub = newStore();

    const { tables, applied } = await runInDurableObject(stub, (instance, state) => ({
      tables: state.storage.sql
        .exec(
          "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE '\\_%' ESCAPE '\\' ORDER BY name",
        )
        .toArray(),
      applied: state.storage.sql.exec('SELECT name FROM _migrations ORDER BY version').toArray(),
    }));

    expect(tables).toEqual([{ name: 'accounts' }, { name: 'api_tokens' }, { name: 'sessions' }]);
    expect(applied.map((row) => row.name)).toEqual(migrationNames);
  });

  it('adds an account, and refuses a second account with the same email address', async () => {
    const store = newStore();
    const userUlid = ulid();

    const first = await store.addAccount({ userUlid, email: 'a@example.com', passwordHash: 'x' });
    const second = await store.addAccount({
      userUlid: ulid(),
      email: 'A@Example.com',
      passwordHash: 'y',
    });

    expect(first).toBe(true);
    expect(second).toBe(false);
    expect(await store.getAccount('a@example.com')).toEqual({
      userUlid,
      email: 'a@example.com',
      passwordHash: 'x',
    });
  });

  it('finds an account without regard to the case of the letters', async () => {
    const store = newStore();
    const userUlid = await addAccount(store);

    expect(await store.getAccount('A@EXAMPLE.COM')).toMatchObject({ userUlid });
    expect(await store.getAccount('b@example.com')).toBeNull();
  });

  it('returns the user of a session until the session expires or is deleted', async () => {
    const store = newStore();
    const userUlid = await addAccount(store);
    const user = { ulid: userUlid, email: 'a@example.com' };

    await store.addSession({ tokenHash: 'live', userUlid, expiresAt: Date.now() + 60000 });
    await store.addSession({ tokenHash: 'old', userUlid, expiresAt: Date.now() - 1 });

    expect(await store.getSessionUser('live')).toEqual(user);
    expect(await store.getSessionUser('old')).toBeNull();
    expect(await store.getSessionUser('unknown')).toBeNull();

    await store.deleteSession('live');

    expect(await store.getSessionUser('live')).toBeNull();
  });

  it('deletes the expired sessions when it adds a session', async () => {
    const stub = newStore();
    const userUlid = await addAccount(stub);
    await stub.addSession({ tokenHash: 'old', userUlid, expiresAt: Date.now() - 1 });

    await stub.addSession({ tokenHash: 'new', userUlid, expiresAt: Date.now() + 60000 });

    const rows = await runInDurableObject(stub, (instance, state) =>
      state.storage.sql.exec('SELECT token_hash FROM sessions').toArray(),
    );
    expect(rows).toEqual([{ token_hash: 'new' }]);
  });

  it('keeps one API token for each user: a new token replaces the old token', async () => {
    const store = newStore();
    const userUlid = await addAccount(store);

    await store.setApiToken({ userUlid, tokenHash: 'first' });
    await store.setApiToken({ userUlid, tokenHash: 'second' });

    expect(await store.getApiTokenUser('first')).toBeNull();
    expect(await store.getApiTokenUser('second')).toEqual({
      ulid: userUlid,
      email: 'a@example.com',
    });
  });

  it('deletes the API token of a user', async () => {
    const store = newStore();
    const userUlid = await addAccount(store);
    await store.setApiToken({ userUlid, tokenHash: 'token' });

    await store.deleteApiToken(userUlid);
    await store.deleteApiToken(userUlid);

    expect(await store.getApiTokenUser('token')).toBeNull();
  });
});
