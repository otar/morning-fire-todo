# Add a read-model class

A read-model class is a SQLite Durable Object class that keeps one read model (D-60). The example adds `WorkspacesReadModel` and its projection `WorkspacesProjection`.

1. Give the class a name with a plural noun and `ReadModel` (D-50).
2. Make the class `src/read-models/<Class>.js` (D-61, D-63). Write the migrations as one object literal in the call of `runMigrations()`, in the constructor (D-64). Do not make a migrations file. Obey the rules of [durable-migrations](../../AGENTS.md#durable-migrations). Give each RPC method a JSDoc `@param` and `@returns` (D-66).

   `src/read-models/WorkspacesReadModel.js`:

   ```js
   // The read-model class of the workspaces (D-60). One named instance, 'global', keeps all workspaces
   // (D-62).
   import { DurableObject } from 'cloudflare:workers';
   import { runMigrations } from 'durable-migrations';

   /** @typedef {{ ulid: string, ownerUlid: string }} Workspace */

   export class WorkspacesReadModel extends DurableObject {
     constructor(ctx, env) {
       super(ctx, env);
       // Do not catch an error from runMigrations(). Then no request gets the old schema (D-63).
       ctx.blockConcurrencyWhile(async () => {
         // The migrations of WorkspacesReadModel (D-64). Add a new migration only at the end. Do not
         // change, move, or remove a deployed migration. AGENTS.md gives all rules of
         // durable-migrations.
         runMigrations(ctx.storage, {
           create_workspaces: `
             CREATE TABLE workspaces (
               ulid       TEXT PRIMARY KEY,
               owner_ulid TEXT NOT NULL,
               version    INTEGER NOT NULL
             );
             CREATE INDEX workspaces_owner_ulid ON workspaces (owner_ulid);
           `,
         });
       });
     }

     // Writes a workspace for WorkspacesProjection. The version guard keeps the row if an event comes
     // again, or if an older event comes (D-56).
     /**
      * @param {{ ulid: string, ownerUlid: string, version: number }} workspace
      * @returns {void}
      */
     putWorkspace({ ulid, ownerUlid, version }) {
       this.ctx.storage.sql.exec(
         `INSERT INTO workspaces (ulid, owner_ulid, version) VALUES (?, ?, ?)
          ON CONFLICT (ulid) DO UPDATE SET owner_ulid = excluded.owner_ulid, version = excluded.version
          WHERE excluded.version > workspaces.version`,
         ulid,
         ownerUlid,
         version,
       );
     }

     // Returns the workspace of a user for GetWorkspaceHandler, or null if the user has no workspace.
     // The method returns only plain JSON values (D-65).
     /**
      * @param {string} ownerUlid
      * @returns {Workspace | null}
      */
     getWorkspaceOfOwner(ownerUlid) {
       const [workspace] = /** @type {Workspace[]} */ (
         this.ctx.storage.sql
           .exec(
             'SELECT ulid, owner_ulid AS ownerUlid FROM workspaces WHERE owner_ulid = ? ORDER BY ulid LIMIT 1',
             ownerUlid,
           )
           .toArray()
       );
       return workspace ?? null;
     }
   }
   ```

3. Export the class from the Worker entry, after the other class exports (D-61, D-126).

   `src/index.js`, after the last class export:

   ```js
   export { WorkspacesReadModel } from '#/read-models/WorkspacesReadModel.js';
   ```

4. In `wrangler.jsonc`, add a binding and an entry in `exports` (D-61). Do not add the field `migrations`. If `wrangler.jsonc` has an environment in the field `env`, also add the binding to the field `durable_objects` of the environment. An environment does not get this field from the top level.

   `wrangler.jsonc`, at the end of `durable_objects.bindings`:

   ```jsonc
   { "name": "WORKSPACES_READ_MODEL", "class_name": "WorkspacesReadModel" },
   ```

   At the end of `exports`:

   ```jsonc
   "WorkspacesReadModel": { "type": "durable-object", "storage": "sqlite" },
   ```

5. Run `npm run fix`. It runs `wrangler types`. Then `env.WORKSPACES_READ_MODEL` has the type of the class (D-81).
6. Make the projection `src/consumers/projections/<Name>.js` (D-50, D-124). In the projection, write each row with a version guard (D-56). Get the stub with `readModel()` of `src/lib/durableObjects.js` (D-62, D-143). If `src/index.js` has no `scheduled()`, also do step 10 of [Add a consumer](add-a-consumer.md) (D-79).

   `src/consumers/projections/WorkspacesProjection.js`:

   ```js
   // Writes each workspace event to WorkspacesReadModel (D-56).
   import { env } from 'cloudflare:workers';
   import { EventConsumer } from 'durable-events';
   import WorkspaceOpened from '#/events/WorkspaceOpened.js';
   import { readModel } from '#/lib/durableObjects.js';

   export default class WorkspacesProjection extends EventConsumer {
     /** @param {import('durable-events').Recorded} event */
     async handle(event) {
       switch (true) {
         case event instanceof WorkspaceOpened:
           await readModel(env.WORKSPACES_READ_MODEL).putWorkspace({
             ulid: event.meta.aggregateUlid,
             ownerUlid: event.ownerUlid,
             version: event.meta.version,
           });
           break;
       }
     }
   }
   ```

7. If the projection gets more than one event class, write one case for each event class. `UsersProjection` is the example.
8. If the value of a field can change, do not make this field the primary key. Make the ULID of the aggregate the primary key of the row. Add an index on the field. The event has only the new value.
9. If the projection keeps data of an aggregate type that the project erases with `forget()`, add the method `forget()`. Add an RPC method that deletes the data. See [Erase personal data](erase-personal-data.md) (D-73).
10. Add the test of the read-model class. Use a new instance for each test. Give each RPC method a test (D-86). A test cannot import the migrations of the constructor. Thus add the constant `migrationNames` with the name of each migration, in order. Compare the names in `_migrations` with this constant (D-86).

    `test/read-models/WorkspacesReadModel.test.js`:

    ```js
    import { runInDurableObject } from 'cloudflare:test';
    import { env } from 'cloudflare:workers';
    import { ulid } from 'durable-events';
    import { describe, expect, it } from 'vitest';

    // Each test uses a new instance. Thus each test starts with an empty database (D-86).
    const newReadModel = () => env.WORKSPACES_READ_MODEL.getByName(ulid());

    // The names of all migrations in the constructor of WorkspacesReadModel, in their order. A test
    // cannot import the migrations of the constructor. When you add a migration, add its name at the
    // end.
    const migrationNames = ['create_workspaces'];

    describe('WorkspacesReadModel', () => {
      it('runs all migrations in a new instance', async () => {
        const stub = newReadModel();

        const { tables, names } = await runInDurableObject(stub, (instance, state) => ({
          tables: state.storage.sql
            .exec("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'workspaces'")
            .toArray(),
          names: state.storage.sql.exec('SELECT name FROM _migrations ORDER BY version').toArray(),
        }));

        expect(tables).toEqual([{ name: 'workspaces' }]);
        expect(names.map((row) => row.name)).toEqual(migrationNames);
      });

      it('returns null for a user without a workspace', async () => {
        expect(await newReadModel().getWorkspaceOfOwner(ulid())).toBeNull();
      });

      it('returns the workspace of a user', async () => {
        const stub = newReadModel();
        const workspaceUlid = ulid();
        const ownerUlid = ulid();

        await stub.putWorkspace({ ulid: workspaceUlid, ownerUlid, version: 1 });
        await stub.putWorkspace({ ulid: workspaceUlid, ownerUlid, version: 1 });

        expect(await stub.getWorkspaceOfOwner(ownerUlid)).toEqual({
          ulid: workspaceUlid,
          ownerUlid,
        });
      });
    });
    ```

11. Add the test of the projection. Give the same event two times (D-86). The projection writes to the instance `'global'`. Thus use new ULIDs as keys in the test (D-89).

    `test/consumers/projections/WorkspacesProjection.test.js`:

    ```js
    import { env } from 'cloudflare:workers';
    import { testEvent, ulid } from 'durable-events';
    import { describe, expect, it } from 'vitest';
    import WorkspacesProjection from '#/consumers/projections/WorkspacesProjection.js';
    import WorkspaceOpened from '#/events/WorkspaceOpened.js';
    import { readModel } from '#/lib/durableObjects.js';

    describe('WorkspacesProjection', () => {
      // All tests of this file use the instance 'global'. Thus the test uses new ULIDs as keys (D-89).
      it('writes one row if the same event comes two times', async () => {
        const projection = new WorkspacesProjection();
        const aggregateUlid = ulid();
        const ownerUlid = ulid();
        const event = testEvent(new WorkspaceOpened({ ownerUlid }), { aggregateUlid, version: 1 });

        await projection.handle(event);
        await projection.handle(event);

        const workspace = await readModel(env.WORKSPACES_READ_MODEL).getWorkspaceOfOwner(ownerUlid);
        expect(workspace).toEqual({ ulid: aggregateUlid, ownerUlid });
      });
    });
    ```

12. If the new read model needs the old events, tell the person to run `replay()` for the projection (D-73, D-91). `README.md` shows the admin calls.
13. Add the class and its binding to the list of Durable Object classes in the section Architecture of `README.md` (D-110). If the section Staging environment of `README.md` shows the bindings, also add the binding there.

    `README.md`, section Architecture, at the end of the list of Durable Object classes:

    ```md
    - The read-model class `WorkspacesReadModel`, with the binding `WORKSPACES_READ_MODEL`.
    ```

    In the section Staging environment, in the field `bindings` of step 1, after the last binding:

    ```jsonc
    { "name": "WORKSPACES_READ_MODEL", "class_name": "WorkspacesReadModel" },
    ```

14. Run `npm run fix` (D-82).
15. Run `npm run check`.
