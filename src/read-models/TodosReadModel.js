// The read-model class of the todos (D-60, D-140). One named instance, 'global', keeps all todos
// (D-62). A deleted todo keeps its row with deleted = 1. Thus the version guard also refuses an
// older event after the delete (D-56).
import { DurableObject } from 'cloudflare:workers';
import { runMigrations } from 'durable-migrations';

/** @typedef {{ ulid: string, title: string, done: boolean }} Todo */

// SQLite has no boolean type. The table keeps 0 or 1. The RPC methods return true or false (D-65).
/** @param {{ ulid: string, title: string, done: number }} row */
function toTodo(row) {
  return { ulid: row.ulid, title: row.title, done: row.done === 1 };
}

export class TodosReadModel extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // Do not catch an error from runMigrations(). Then no request gets the old schema (D-63).
    ctx.blockConcurrencyWhile(async () => {
      // The migrations of TodosReadModel (D-64). Add a new migration only at the end. Do not
      // change, move, or remove a deployed migration. AGENTS.md gives all rules of
      // durable-migrations.
      runMigrations(ctx.storage, {
        create_todos: `
          CREATE TABLE todos (
            ulid       TEXT PRIMARY KEY,
            owner_ulid TEXT NOT NULL,
            title      TEXT NOT NULL,
            done       INTEGER NOT NULL,
            deleted    INTEGER NOT NULL,
            version    INTEGER NOT NULL
          );
          CREATE INDEX todos_owner_ulid ON todos (owner_ulid, ulid);
        `,
      });
    });
  }

  // Adds a todo for TodosProjection. The version guard keeps the row if an event comes again, or if
  // an older event comes (D-56).
  /**
   * @param {{ ulid: string, ownerUlid: string, title: string, version: number }} todo
   * @returns {void}
   */
  addTodo({ ulid, ownerUlid, title, version }) {
    this.ctx.storage.sql.exec(
      `INSERT INTO todos (ulid, owner_ulid, title, done, deleted, version) VALUES (?, ?, ?, 0, 0, ?)
       ON CONFLICT (ulid) DO UPDATE SET
         owner_ulid = excluded.owner_ulid, title = excluded.title, version = excluded.version
       WHERE excluded.version > todos.version`,
      ulid,
      ownerUlid,
      title,
      version,
    );
  }

  // Writes the title of a todo for TodosProjection, with the version guard (D-56).
  /**
   * @param {{ ulid: string, title: string, version: number }} todo
   * @returns {void}
   */
  putTodoTitle({ ulid, title, version }) {
    this.ctx.storage.sql.exec(
      'UPDATE todos SET title = ?, version = ? WHERE ulid = ? AND version < ?',
      title,
      version,
      ulid,
      version,
    );
  }

  // Writes the state done or not done of a todo for TodosProjection, with the version guard (D-56).
  /**
   * @param {{ ulid: string, done: boolean, version: number }} todo
   * @returns {void}
   */
  putTodoDone({ ulid, done, version }) {
    this.ctx.storage.sql.exec(
      'UPDATE todos SET done = ?, version = ? WHERE ulid = ? AND version < ?',
      done ? 1 : 0,
      version,
      ulid,
      version,
    );
  }

  // Marks a todo as deleted for TodosProjection, with the version guard (D-56).
  /**
   * @param {{ ulid: string, version: number }} todo
   * @returns {void}
   */
  markTodoDeleted({ ulid, version }) {
    this.ctx.storage.sql.exec(
      'UPDATE todos SET deleted = 1, version = ? WHERE ulid = ? AND version < ?',
      version,
      ulid,
      version,
    );
  }

  // Returns one todo of an owner for GetTodoHandler. Returns null for an unknown ULID, for a todo
  // of another owner, and for a deleted todo.
  /**
   * @param {{ ulid: string, ownerUlid: string }} key
   * @returns {Todo | null}
   */
  getTodo({ ulid, ownerUlid }) {
    const [row] = /** @type {{ ulid: string, title: string, done: number }[]} */ (
      this.ctx.storage.sql
        .exec(
          'SELECT ulid, title, done FROM todos WHERE ulid = ? AND owner_ulid = ? AND deleted = 0',
          ulid,
          ownerUlid,
        )
        .toArray()
    );
    return row === undefined ? null : toTodo(row);
  }

  // Returns one page of the todos of an owner for ListTodosHandler, after the ULID `after`, in ULID
  // order (D-46). The list has no deleted todo.
  /**
   * @param {{ ownerUlid: string, limit: number, after?: string }} page
   * @returns {{ todos: Todo[], next: string | null }}
   */
  listTodos({ ownerUlid, limit, after }) {
    const rows = /** @type {{ ulid: string, title: string, done: number }[]} */ (
      this.ctx.storage.sql
        .exec(
          `SELECT ulid, title, done FROM todos
           WHERE owner_ulid = ? AND deleted = 0 AND ulid > ? ORDER BY ulid LIMIT ?`,
          ownerUlid,
          after ?? '',
          limit + 1,
        )
        .toArray()
    );
    const todos = rows.slice(0, limit).map(toTodo);
    return { todos, next: rows.length > limit ? todos.at(-1).ulid : null };
  }
}
