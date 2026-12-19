// The read-model class of the users (D-60). One named instance, 'global', keeps all users (D-62).
import { DurableObject } from 'cloudflare:workers';
import { runMigrations } from 'durable-migrations';

/** @typedef {{ ulid: string, email: string }} User */

export class UsersReadModel extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // Do not catch an error from runMigrations(). Then no request gets the old schema (D-63).
    ctx.blockConcurrencyWhile(async () => {
      // The migrations of UsersReadModel (D-64). Add a new migration only at the end. Do not
      // change, move, or remove a deployed migration. AGENTS.md gives all rules of
      // durable-migrations.
      runMigrations(ctx.storage, {
        create_users: `
          CREATE TABLE users (
            ulid    TEXT PRIMARY KEY,
            email   TEXT NOT NULL,
            version INTEGER NOT NULL
          );
        `,
      });
    });
  }

  // Adds or updates a user for UsersProjection. The version guard keeps the row if an event comes
  // again, or if an older event comes (D-56).
  /**
   * @param {{ ulid: string, email: string, version: number }} user
   * @returns {void}
   */
  addUser({ ulid, email, version }) {
    this.ctx.storage.sql.exec(
      `INSERT INTO users (ulid, email, version) VALUES (?, ?, ?)
       ON CONFLICT (ulid) DO UPDATE SET email = excluded.email, version = excluded.version
       WHERE excluded.version > users.version`,
      ulid,
      email,
      version,
    );
  }

  // Returns one user for GetUserHandler, or null for an unknown ULID.
  /**
   * @param {string} ulid
   * @returns {User | null}
   */
  getUser(ulid) {
    const [user] = /** @type {User[]} */ (
      this.ctx.storage.sql.exec('SELECT ulid, email FROM users WHERE ulid = ?', ulid).toArray()
    );
    return user ?? null;
  }

  // Returns one page of users for ListUsersHandler, after the ULID `after`, in ULID order (D-46).
  /**
   * @param {{ limit: number, after?: string }} page
   * @returns {{ users: User[], next: string | null }}
   */
  listUsers({ limit, after }) {
    const rows = /** @type {User[]} */ (
      this.ctx.storage.sql
        .exec(
          'SELECT ulid, email FROM users WHERE ulid > ? ORDER BY ulid LIMIT ?',
          after ?? '',
          limit + 1,
        )
        .toArray()
    );
    const users = rows.slice(0, limit);
    return { users, next: rows.length > limit ? users.at(-1).ulid : null };
  }
}
