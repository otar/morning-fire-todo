# Add a migration

A migration is a SQL change of the database of a read-model class. durable-migrations runs the new migrations at the next start of each instance (D-63). This recipe adds an index to `UsersReadModel`. The second example, [Add a column for a new state](#add-a-column-for-a-new-state), adds a column.

1. Add the migration at the end of the object literal in the call of `runMigrations()`, in the constructor. Give it a descriptive snake_case name that no other migration has (D-64). Then add the name of the migration at the end of the constant `migrationNames` of the read-model test (D-86).

   `src/read-models/UsersReadModel.js`, the constructor:

   ```js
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
         add_users_email_index: 'CREATE INDEX users_email ON users (email);',
       });
     });
   }
   ```

   `test/read-models/UsersReadModel.test.js`, the constant `migrationNames`:

   ```js
   const migrationNames = ['create_users', 'add_users_email_index'];
   ```

2. Do not change, move, or remove a deployed migration. To correct an error, add a new migration (D-64).
3. Make sure that the migration is compatible with the old code that you can roll back to. See [durable-migrations](../../AGENTS.md#durable-migrations).
4. If the project is in production and the migration is not safe in one deploy, make two changes. Tell the person to deploy the first change before the second change (D-64, D-91). See [durable-migrations](../../AGENTS.md#durable-migrations).
5. Add a test on an instance with the old schema. The test makes the schema of the deployed code, adds old rows, and starts the instance again. A test cannot import the migrations of the constructor. Thus the test file keeps a copy of each deployed migration in the constant `deployedMigrations` (D-64).

   `test/read-models/UsersReadModel.test.js`: add `evictDurableObject` to the import from `'cloudflare:test'`. Add the import of `runMigrations` after the import of `ulid`. Keep the other imports.

   ```js
   import { evictDurableObject, runInDurableObject } from 'cloudflare:test';
   ```

   ```js
   import { runMigrations } from 'durable-migrations';
   ```

   After the constant `migrationNames`:

   ```js
   // A copy of the migrations of the deployed code, for the tests on an instance with the old schema.
   // When a person deploys a migration, add a copy of it at the end. Do not change the other entries.
   const deployedMigrations = {
     create_users: `
       CREATE TABLE users (
         ulid    TEXT PRIMARY KEY,
         email   TEXT NOT NULL,
         version INTEGER NOT NULL
       );
     `,
   };
   ```

   After the constant `deployedMigrations`:

   ```js
   // Makes the schema of the deployed code in a new instance, and adds two old rows. `deployed` is the
   // number of deployed migrations. Then the function stops the instance and returns a new stub. The
   // next call starts the instance again, and the constructor runs the new migrations (D-63).
   async function startWithOldSchema(deployed) {
     const name = ulid();
     const stub = env.USERS_READ_MODEL.getByName(name);

     // The constructor ran all migrations. Remove them, make the old schema, and add old rows. Two
     // users can have the same email address (D-53).
     const oldVersion = await runInDurableObject(stub, async (instance, state) => {
       await state.storage.deleteAll();
       runMigrations(
         state.storage,
         Object.fromEntries(Object.entries(deployedMigrations).slice(0, deployed)),
       );
       state.storage.sql.exec(
         `INSERT INTO users (ulid, email, version) VALUES (?, 'a@example.com', 1), (?, 'a@example.com', 1)`,
         ulid(),
         ulid(),
       );
       return state.storage.sql.exec('SELECT max(version) AS v FROM _migrations').one().v;
     });
     // Without this check, a setup that is not correct also passes.
     expect(oldVersion).toBe(deployed);

     // The type of evictDurableObject() accepts only a stub without a class. Thus the JSDoc cast goes
     // through unknown, as in the cron test (D-86).
     await evictDurableObject(/** @type {DurableObjectStub} */ (/** @type {unknown} */ (stub)));
     return env.USERS_READ_MODEL.getByName(name);
   }
   ```

   At the end of `describe()`:

   ```js
   // The deployed code has only the first migration. The constructor runs the new migrations on the
   // old rows.
   it('adds the index users_email to an instance with the old schema', async () => {
     const stub = await startWithOldSchema(1);

     const result = await runInDurableObject(stub, (instance, state) => ({
       version: state.storage.sql.exec('SELECT max(version) AS version FROM _migrations').one()
         .version,
       indexes: state.storage.sql
         .exec("SELECT name FROM sqlite_master WHERE type = 'index' AND name = 'users_email'")
         .toArray(),
       rows: state.storage.sql.exec('SELECT COUNT(*) AS count FROM users').one().count,
     }));

     expect(result.version).toBe(migrationNames.length);
     expect(result.indexes).toEqual([{ name: 'users_email' }]);
     expect(result.rows).toBe(2);
   });
   ```

6. Give `startWithOldSchema()` the number of deployed migrations. Make sure that `deployedMigrations` contains a copy of each deployed migration, in the order of the constructor. If the project is not in production, the deployed migrations are the migrations before your change. If one change adds more than one migration, give this number to each old-schema test of the change.
7. Use `Object.fromEntries()` only in a test, not in the constructor of the read-model class. `slice()` keeps the order of the object keys. Add a new entry to `deployedMigrations` only at the end. Make sure that its SQL text is equal to the SQL text in the constructor. No test compares the two texts (D-64).
8. In the test, make sure that the result of the migration exists. For an index or a table, read `sqlite_master`. For a column, read `pragma_table_info()`, as in [Add a column for a new state](#add-a-column-for-a-new-state).
9. Add old rows that can break the new migration. For example, two rows with the same email address break a `UNIQUE` index.
10. If the migration changes many rows, measure its time. See [durable-migrations](../../AGENTS.md#durable-migrations).
11. Run `npm run fix` (D-82).
12. Run `npm run check`.

With `CREATE UNIQUE INDEX`, this test fails with the error `[migrations] Migration 2 (add_users_email_index) failed`, and the cause `UNIQUE constraint failed`. The example index is not `UNIQUE`, because two users can have the same email address (D-53).

## Add a column for a new state

After the recipes [Add an event](add-an-event.md) and [Add a command](add-a-command.md), the user has a name. But `UsersReadModel` has no name. This example adds the column `name`, and the full chain from the migration to the API documents.

1. Add the migration at the end of the object literal in the call of `runMigrations()` (D-64). The column accepts `NULL`. Thus the old rows get `NULL`, and the old `INSERT` statements still work. See [durable-migrations](../../AGENTS.md#durable-migrations), section "Schema compatible with old code". Then add the name of the migration at the end of the constant `migrationNames` of the read-model test (D-86).

   `src/read-models/UsersReadModel.js`, the constructor:

   ```js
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
         add_users_email_index: 'CREATE INDEX users_email ON users (email);',
         add_users_name: 'ALTER TABLE users ADD COLUMN name TEXT DEFAULT NULL',
       });
     });
   }
   ```

   `test/read-models/UsersReadModel.test.js`, the constant `migrationNames`:

   ```js
   const migrationNames = ['create_users', 'add_users_email_index', 'add_users_name'];
   ```

2. Add an RPC method that writes the new column with a version guard (D-56). Give it a JSDoc `@param` and `@returns {void}` (D-66). The form of the SQL comes from the durable-events README, section Consumers (`UserMarkedActive`). For an event with no fields, the RPC method gets only `ulid` and `version`. Then the SQL sets a constant value, for example `SET deactivated = 1`.

   `src/read-models/UsersReadModel.js`, after the method `addUser()`:

   ```js
   // Writes the name of a user for UsersProjection. The version guard keeps the row if an event comes
   // again, or if an older event comes (D-56).
   /**
    * @param {{ ulid: string, name: string, version: number }} user
    * @returns {void}
    */
   putUserName({ ulid, name, version }) {
     this.ctx.storage.sql.exec(
       'UPDATE users SET name = ?, version = ? WHERE ulid = ? AND version < ?',
       name,
       version,
       ulid,
       version,
     );
   }
   ```

3. In the projection, add a case for the event. The case calls the new RPC method (D-56). It gets the stub with `readModel()` of `src/lib/durableObjects.js` (D-62, D-139).

   `src/consumers/projections/UsersProjection.js`, after the import of `UserEmailChanged`:

   ```js
   import UserNameChanged from '#/events/UserNameChanged.js';
   ```

   In `handle()`, after the `break;` of the case group of `UserRegistered` and `UserEmailChanged`:

   ```js
   case event instanceof UserNameChanged:
     await readModel(env.USERS_READ_MODEL).putUserName({
       ulid: event.meta.aggregateUlid,
       name: event.name,
       version: event.meta.version,
     });
     break;
   ```

4. Return the new field from each RPC method for the query handlers. Change the typedef `User` and the `SELECT` statements. The field `name` has the type `string | null`. SQLite has no boolean type. For a boolean field, store the INTEGER 0 or 1. Then change the value to `true` or `false` before the RPC method returns the row, for example `deactivated: row.deactivated === 1` (D-65).

   `src/read-models/UsersReadModel.js`, the typedef:

   ```js
   /** @typedef {{ ulid: string, email: string, name: string | null }} User */
   ```

   The method `getUser()`. Replace the whole method:

   ```js
   // Returns one user for GetUserHandler, or null for an unknown ULID.
   /**
    * @param {string} ulid
    * @returns {User | null}
    */
   getUser(ulid) {
     const [user] = /** @type {User[]} */ (
       this.ctx.storage.sql
         .exec('SELECT ulid, email, name FROM users WHERE ulid = ?', ulid)
         .toArray()
     );
     return user ?? null;
   }
   ```

   In `listUsers()`:

   ```js
   'SELECT ulid, email, name FROM users WHERE ulid > ? ORDER BY ulid LIMIT ?',
   ```

5. Add a test of the new RPC method (D-86).

   `test/read-models/UsersReadModel.test.js`, at the end of `describe()`:

   ```js
   it('writes the name of a user, and keeps the name of the higher version', async () => {
     const stub = newReadModel();
     const userUlid = ulid();
     await stub.addUser({ ulid: userUlid, email: 'a@example.com', version: 1 });

     await stub.putUserName({ ulid: userUlid, name: 'Bob', version: 3 });
     await stub.putUserName({ ulid: userUlid, name: 'Ada', version: 2 });

     expect(await stub.getUser(userUlid)).toEqual({
       ulid: userUlid,
       email: 'a@example.com',
       name: 'Bob',
     });
   });
   ```

6. Add a test of the migration on an instance with the old schema. The function `startWithOldSchema()` and the constant `deployedMigrations` come from [Add a migration](#add-a-migration). In the order of the recipes, one change adds the two migrations. Thus the deployed code has only the first migration. `deployedMigrations` stays the same, and the example gives 1. If the project deployed the change of [Add a migration](#add-a-migration) before, add a copy of its migration to `deployedMigrations`. Then give 2 (step 6 of [Add a migration](#add-a-migration)).

   `test/read-models/UsersReadModel.test.js`, at the end of `describe()`:

   ```js
   // The deployed code has only the first migration. The old rows get NULL in the new column.
   it('adds the column name to an instance with the old schema', async () => {
     const stub = await startWithOldSchema(1);

     const result = await runInDurableObject(stub, (instance, state) => ({
       version: state.storage.sql.exec('SELECT max(version) AS version FROM _migrations').one()
         .version,
       columns: state.storage.sql
         .exec("SELECT name FROM pragma_table_info('users') WHERE name = 'name'")
         .toArray(),
       names: state.storage.sql.exec('SELECT name FROM users').toArray(),
     }));

     expect(result.version).toBe(migrationNames.length);
     expect(result.columns).toEqual([{ name: 'name' }]);
     expect(result.names).toEqual([{ name: null }, { name: null }]);
   });
   ```

7. Add a test of the projection. Give the same event two times, and an older event (D-56, D-86). Get the stub with `readModel()` of `src/lib/durableObjects.js` (D-62, D-139).

   `test/consumers/projections/UsersProjection.test.js`, after the import of `UserEmailChanged`:

   ```js
   import UserNameChanged from '#/events/UserNameChanged.js';
   ```

   At the end of `describe()`:

   ```js
   it('keeps the newer name if the same event or an older event comes again', async () => {
     const projection = new UsersProjection();
     const aggregateUlid = ulid();
     const named = testEvent(new UserNameChanged({ name: 'Bob' }), { aggregateUlid, version: 3 });

     await projection.handle(
       testEvent(new UserRegistered({ email: 'a@example.com' }), { aggregateUlid, version: 1 }),
     );
     await projection.handle(named);
     await projection.handle(named);
     await projection.handle(
       testEvent(new UserNameChanged({ name: 'Ada' }), { aggregateUlid, version: 2 }),
     );

     const user = await readModel(env.USERS_READ_MODEL).getUser(aggregateUlid);
     expect(user).toEqual({ ulid: aggregateUlid, email: 'a@example.com', name: 'Bob' });
   });
   ```

8. In each test that compares a full row, add the new field. In the example, these tests now expect `name: null`:

   `test/http/controllers/api/users.test.js`, in the test "registers a user and reads it":

   ```js
   expect(await read.json()).toEqual({ ulid: userUlid, email: 'a@example.com', name: null });
   ```

   In the test "changes the email address of a user":

   ```js
   expect(await read.json()).toEqual({ ulid: userUlid, email: 'b@example.com', name: null });
   ```

   `test/read-models/UsersReadModel.test.js`, in the test "keeps the row of the higher version":

   ```js
   expect(await stub.getUser(userUlid)).toEqual({
     ulid: userUlid,
     email: 'b@example.com',
     name: null,
   });
   ```

   `test/consumers/projections/UsersProjection.test.js`, in the test "keeps the newer email address if an older event comes again":

   ```js
   expect(user).toEqual({ ulid: aggregateUlid, email: 'b@example.com', name: null });
   ```

9. Change the response bodies in the sections API, Quick start, and Architecture of `README.md` (D-110).

   `README.md`, section API, the row of `GET /api/users/:ulid` in the table:

   ```md
   | `GET /api/users/:ulid` | path `ulid` | `GetUser` | 200 `{ ulid, email, name }` |
   ```

   After the item of `POST /api/users` in the list below the table:

   ```md
   - `GET /api/users/:ulid` and `GET /api/users`: `name` is `null` if the user has no name.
   ```

   `README.md`, section Quick start, the last sentence of step 6:

   ```md
   The response gets status 200 and the body `{"ulid":"01KBY8Z3J5R7T9VWXYZ0123456","email":"b@example.com","name":null}`.
   ```

   `README.md`, section Architecture, the last line of the flow `GET /api/users/:ulid`:

   ```text
     -> 200 { "ulid": "...", "email": "...", "name": "..." }
   ```

10. If the project is in production, make two changes. Put the migration and the new RPC method in the first change. Put the projection case that calls the method in the second change. Tell the person to deploy the first change before the second change (D-64, D-91).
11. If the project is in production, put the projection case in the change that records the event. An earlier change is also correct. Then the read model gets each stored event of this class (D-91).
12. If the project stored events of this class before the projection case, `replay()` cannot fill all rows. The version guard refuses an event that is older than the row (D-56). Tell the person this limit (D-91). Ask the person what to do.
13. Run `npm run fix` (D-82).
14. Run `npm run check`.

`replay()` can lose an event that changes only a part of a row. This loss occurs if the read model is empty and live deliveries continue during the replay. `putUserName()` changes only a part of a row. See [durable-events](../../AGENTS.md#durable-events).
