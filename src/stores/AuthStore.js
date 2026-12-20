// The store of the authentication (D-137). It keeps the data that must not be in an event: the
// password hashes, the sessions, and the API tokens (durable-events README, section "Secrets and
// personal data"). The table accounts makes each email address unique. One named instance,
// 'global', keeps all data (D-62). Only the command handlers write this store. The command handlers
// and the authentication guard read it.
import { DurableObject } from 'cloudflare:workers';
import { runMigrations } from 'durable-migrations';

/** @typedef {{ userUlid: string, email: string, passwordHash: string }} Account */
/** @typedef {{ ulid: string, email: string }} AuthenticatedUser */

export class AuthStore extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // Do not catch an error from runMigrations(). Then no request gets the old schema (D-63).
    ctx.blockConcurrencyWhile(async () => {
      // The migrations of AuthStore (D-64). Add a new migration only at the end. Do not change,
      // move, or remove a deployed migration. AGENTS.md gives all rules of durable-migrations. The
      // email addresses are unique without regard to the case of the letters (COLLATE NOCASE).
      runMigrations(ctx.storage, {
        create_accounts: `
          CREATE TABLE accounts (
            user_ulid     TEXT PRIMARY KEY,
            email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
            password_hash TEXT NOT NULL
          );
        `,
        create_sessions: `
          CREATE TABLE sessions (
            token_hash TEXT PRIMARY KEY,
            user_ulid  TEXT NOT NULL,
            expires_at INTEGER NOT NULL
          );
          CREATE INDEX sessions_expires_at ON sessions (expires_at);
        `,
        create_api_tokens: `
          CREATE TABLE api_tokens (
            user_ulid  TEXT PRIMARY KEY,
            token_hash TEXT NOT NULL UNIQUE
          );
        `,
      });
    });
  }

  // Adds an account for RegisterUserHandler. Returns false if an account has the email address
  // already. Then the store changes nothing (D-137).
  /**
   * @param {{ userUlid: string, email: string, passwordHash: string }} account
   * @returns {boolean}
   */
  addAccount({ userUlid, email, passwordHash }) {
    const cursor = this.ctx.storage.sql.exec(
      `INSERT INTO accounts (user_ulid, email, password_hash) VALUES (?, ?, ?)
       ON CONFLICT DO NOTHING`,
      userUlid,
      email,
      passwordHash,
    );
    return cursor.rowsWritten > 0;
  }

  // Returns the account of an email address for StartSessionHandler, or null.
  /**
   * @param {string} email
   * @returns {Account | null}
   */
  getAccount(email) {
    const [account] = /** @type {Account[]} */ (
      this.ctx.storage.sql
        .exec(
          `SELECT user_ulid AS userUlid, email, password_hash AS passwordHash
           FROM accounts WHERE email = ?`,
          email,
        )
        .toArray()
    );
    return account ?? null;
  }

  // Adds a session for StartSessionHandler. The same call deletes the expired sessions.
  /**
   * @param {{ tokenHash: string, userUlid: string, expiresAt: number }} session
   * @returns {void}
   */
  addSession({ tokenHash, userUlid, expiresAt }) {
    this.ctx.storage.sql.exec('DELETE FROM sessions WHERE expires_at <= ?', Date.now());
    this.ctx.storage.sql.exec(
      'INSERT INTO sessions (token_hash, user_ulid, expires_at) VALUES (?, ?, ?)',
      tokenHash,
      userUlid,
      expiresAt,
    );
  }

  // Returns the user of a session that did not expire, for the authentication guard, or null.
  /**
   * @param {string} tokenHash
   * @returns {AuthenticatedUser | null}
   */
  getSessionUser(tokenHash) {
    const [user] = /** @type {AuthenticatedUser[]} */ (
      this.ctx.storage.sql
        .exec(
          `SELECT accounts.user_ulid AS ulid, accounts.email AS email
           FROM sessions JOIN accounts ON accounts.user_ulid = sessions.user_ulid
           WHERE sessions.token_hash = ? AND sessions.expires_at > ?`,
          tokenHash,
          Date.now(),
        )
        .toArray()
    );
    return user ?? null;
  }

  // Deletes a session for EndSessionHandler. An unknown session changes nothing.
  /**
   * @param {string} tokenHash
   * @returns {void}
   */
  deleteSession(tokenHash) {
    this.ctx.storage.sql.exec('DELETE FROM sessions WHERE token_hash = ?', tokenHash);
  }

  // Sets the API token of a user for CreateApiTokenHandler. A user has one API token. Thus the new
  // token replaces the old token (D-137).
  /**
   * @param {{ userUlid: string, tokenHash: string }} apiToken
   * @returns {void}
   */
  setApiToken({ userUlid, tokenHash }) {
    this.ctx.storage.sql.exec(
      `INSERT INTO api_tokens (user_ulid, token_hash) VALUES (?, ?)
       ON CONFLICT (user_ulid) DO UPDATE SET token_hash = excluded.token_hash`,
      userUlid,
      tokenHash,
    );
  }

  // Deletes the API token of a user for RevokeApiTokenHandler. A user without a token changes
  // nothing.
  /**
   * @param {string} userUlid
   * @returns {void}
   */
  deleteApiToken(userUlid) {
    this.ctx.storage.sql.exec('DELETE FROM api_tokens WHERE user_ulid = ?', userUlid);
  }

  // Returns the user of an API token for the authentication guard, or null.
  /**
   * @param {string} tokenHash
   * @returns {AuthenticatedUser | null}
   */
  getApiTokenUser(tokenHash) {
    const [user] = /** @type {AuthenticatedUser[]} */ (
      this.ctx.storage.sql
        .exec(
          `SELECT accounts.user_ulid AS ulid, accounts.email AS email
           FROM api_tokens JOIN accounts ON accounts.user_ulid = api_tokens.user_ulid
           WHERE api_tokens.token_hash = ?`,
          tokenHash,
        )
        .toArray()
    );
    return user ?? null;
  }
}
