# Add a query

A query reads one read model and returns plain JSON values (D-23). The example adds the query `GetWorkspace`. It reads `WorkspacesReadModel` of the recipe [Add a read-model class](add-a-read-model-class.md).

1. If no read model has the data, first do the recipe [Add a read-model class](add-a-read-model-class.md).
2. Give the query a name with `Get` or `List` and a noun (D-50).
3. For a lookup by a field, name the query with `List`, the noun, `By`, and the field, for example `ListUsersByEmail`. It is a list query (D-46, D-50). If no row matches, it returns an empty list, for example `{ users: [], next: null }`. The response then gets status 200.
4. Make the message class `src/queries/<Name>.js` (D-33, D-39).

   `src/queries/GetWorkspace.js`:

   ```js
   // The query to get the workspace of a user. GetWorkspaceHandler reads it from WorkspacesReadModel
   // (D-23).
   export default class GetWorkspace {
     /** @param {{ ownerUlid: string }} fields */
     constructor({ ownerUlid }) {
       this.ownerUlid = ownerUlid;
     }
   }
   ```

5. Make the handler class `src/queries/<Name>Handler.js` (D-121). Get a new stub for the call with `readModel()` of `src/lib/durableObjects.js` (D-62, D-139). If the query for one row finds no row, throw an Error with the code `NOT_FOUND` (D-41).

   `src/queries/GetWorkspaceHandler.js`:

   ```js
   // Reads the workspace of a user from the read model (D-23).
   import { env } from 'cloudflare:workers';
   import { readModel } from '#/lib/durableObjects.js';

   export default class GetWorkspaceHandler {
     /** @param {import('./GetWorkspace.js').default} message */
     async handle({ ownerUlid }) {
       const workspace = await readModel(env.WORKSPACES_READ_MODEL).getWorkspaceOfOwner(ownerUlid);
       // A query for one row throws an Error with the code NOT_FOUND if it finds no row (D-41).
       if (workspace === null) {
         throw Object.assign(new Error('The workspace does not exist.'), { code: 'NOT_FOUND' });
       }
       return workspace;
     }
   }
   ```

6. If the read-model class has no RPC method for the query, add one. `getWorkspaceOfOwner()` is in [Add a read-model class](add-a-read-model-class.md).
7. Add a test for the RPC method to the test of the read-model class (D-86).
8. If no route dispatches the query, do the recipe [Add a route](add-a-route.md). Its route test sends the query through the Worker (D-86).
9. For a list query, return the rows in ULID order, with `limit`, `after`, and `next` (D-46). `ListUsers` is the example. Step 3 of [Add a route](add-a-route.md) gives the full code of the list query `ListUsersByEmail`.
10. Run `npm run fix` (D-82).
11. Run `npm run check`.
