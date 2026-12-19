# Erase personal data

`forget(ulid)` of an aggregate class erases the payloads and the metadata of all events of the aggregate. Then it calls `forget()` of each consumer, so that each consumer can erase its own data (D-73).

After `forget()`, `load()` and `save()` of this ULID throw an error with the code `AGGREGATE_FORGOTTEN`. The response then gets status 410 (D-43). The example adds `DELETE /api/users/:ulid`.

`ForgetUserHandler` is the second exception of D-22. It loads the user to make sure that the user exists. Then it calls `forget()`, not `save()` (D-22, D-73).

1. Add a command pair for the erasure (D-22).

   `src/commands/ForgetUser.js`:

   ```js
   // The command to erase the personal data of a user (D-73). The controller did not examine
   // userUlid. load() refuses a value that is not a ULID (D-35).
   export default class ForgetUser {
     /** @param {{ userUlid: string }} fields */
     constructor({ userUlid }) {
       this.userUlid = userUlid;
     }
   }
   ```

2. In the handler, first make sure that the aggregate exists. `forget()` of an unknown ULID also marks this ULID as forgotten.
3. For a forgotten aggregate, call `forget()` again. Then `forget()` of each consumer runs again, for example after a `ConsumerError`.

   `src/commands/ForgetUserHandler.js`:

   ```js
   // Erases the personal data of a user with forget() of durable-events (D-73). forget() erases the
   // payloads of all events of the user, and calls forget() of each consumer. This handler is the
   // second exception of D-22: it calls forget(), not save(). The handler returns nothing (D-29).
   import UserAggregateRoot from '#/aggregates/UserAggregateRoot.js';

   export default class ForgetUserHandler {
     /** @param {import('./ForgetUser.js').default} message */
     async handle({ userUlid }) {
       // forget() of an unknown ULID also marks this ULID as forgotten. Thus first make sure that the
       // user exists. For a forgotten user, forget() runs again. This also runs forget() of each
       // consumer again, for example after a ConsumerError (D-22, D-73).
       const user = await UserAggregateRoot.load(userUlid).catch((error) => {
         if (error.code === 'AGGREGATE_FORGOTTEN') {
           return null;
         }
         throw error;
       });
       if (user?.version === 0) {
         throw Object.assign(new Error('The user does not exist.'), { code: 'NOT_FOUND' });
       }
       await UserAggregateRoot.forget(userUlid);
     }
   }
   ```

4. In each consumer that keeps data of the aggregate, add the method `forget(aggregateUlid, aggregateType)` (D-73).
5. In `forget()`, erase only the data of the aggregate type of the consumer. Two aggregates of different types can have the same ULID.

   `src/consumers/projections/UsersProjection.js`, after the method `handle()`:

   ```js
   // forget() of an aggregate calls this method for each aggregate type (D-73). Two aggregates of
   // different types can have the same ULID. Thus the method deletes the row only for a user.
   /**
    * @param {string} aggregateUlid
    * @param {string} aggregateType
    */
   async forget(aggregateUlid, aggregateType) {
     if (aggregateType !== 'UserAggregateRoot') {
       return;
     }
     await env.USERS_READ_MODEL.getByName('global').deleteUser(aggregateUlid);
   }
   ```

6. The data of another aggregate type can contain the ULID of the user. If a consumer keeps only this data, do not give this consumer a method `forget()` (D-73). An example is `WorkspacesProjection`. After the erasure of a user, the workspace row stays.
7. Add the RPC method that deletes the row to the read-model class (D-66).

   `src/read-models/UsersReadModel.js`, before the method `getUser()`:

   ```js
   // Deletes a user for the method forget() of UsersProjection (D-73).
   /**
    * @param {string} ulid
    * @returns {void}
    */
   deleteUser(ulid) {
     this.ctx.storage.sql.exec('DELETE FROM users WHERE ulid = ?', ulid);
   }
   ```

8. If the project is in production, make one change with only the new RPC method. Tell the person to deploy this change before the change that calls the method (D-91).
9. Add the route. After a `ConsumerError` of `forget()`, the router returns status 202 with the body `{ ulid }` (D-44). The cron trigger does not repeat `forget()`. Thus the end user sends the request again. The controller `forgetUserController` is in the file of the API controllers of the user (D-47).

   `src/http/controllers/api/users.js`, before the import of `RegisterUser`:

   ```js
   import ForgetUser from '#/commands/ForgetUser.js';
   ```

   Before the comment of the function `getUserController()`:

   ```js
   // Erases the personal data of a user: DELETE /api/users/:ulid (D-73). The response gets status 204
   // (D-49). The controller does not examine the path ULID. load() refuses a value that is not a ULID.
   // Then the response gets status 404 (D-35). After a ConsumerError of forget(), the router returns
   // status 202 with the body { ulid } (D-44). The cron trigger does not repeat forget(). Thus the end
   // user sends the request again.
   export async function forgetUserController(request) {
     await command(new ForgetUser({ userUlid: request.params.ulid }));
     return new Response(null, { status: 204 });
   }
   ```

   `src/http/routes/api.js`, the import from `#/http/controllers/api/users.js`. Add `forgetUserController` to it. In the order of the recipes, the import is:

   ```js
   import {
     changeUserEmailController,
     changeUserNameController,
     forgetUserController,
     getUserController,
     listUsersController,
     registerUserController,
   } from '#/http/controllers/api/users.js';
   ```

   In `apiRoutes()`, after `router.get('/users/:ulid', getUserController);`:

   ```js
   router.delete('/users/:ulid', forgetUserController);
   ```

10. Add the route to the section API of `README.md` (D-110). Put the row in the table after the row of `GET /api/users/:ulid`:

    ```md
    | `DELETE /api/users/:ulid` | path `ulid` | `ForgetUser` | 204 |
    ```

    Put this item before the item about a ULID in the path that is not valid:

    ```md
    - `DELETE /api/users/:ulid`: erases the personal data of the user (D-73). An unknown user gets status 404. After the erasure, `GET /api/users/:ulid` gets status 404, and `PUT /api/users/:ulid/email` gets status 410 (D-43). After a `ConsumerError`, the response gets status 202 with the body `{ ulid }`. Then send the request again (D-44, D-49).
    ```

    If the project has the workspaces of [Add a consumer](add-a-consumer.md), add this sentence at the end of the item:

    ```md
    The workspace of the user stays, with the ULID of the user (D-73).
    ```

11. Add the tests of the route, of the consumer, and of the RPC method (D-86). After the erasure, the read model has no row of the user. Thus `GET /api/users/:ulid` gets status 404. A change of the user gets status 410, because `load()` throws an error with the code `AGGREGATE_FORGOTTEN` (D-43). The function `register()` is in step 7 of [Add a route](add-a-route.md).

    `test/http/controllers/api/users.test.js`, before the test "lists the users in pages":

    ```js
    it('erases the data of a user', async () => {
      const userUlid = await register('a@example.com');

      const erased = await api('DELETE', `/users/${userUlid}`);
      const again = await api('DELETE', `/users/${userUlid}`);
      const read = await api('GET', `/users/${userUlid}`);
      const changed = await api('PUT', `/users/${userUlid}/email`, { email: 'b@example.com' });

      expect(erased.status).toBe(204);
      expect(again.status).toBe(204);
      expect(read.status).toBe(404);
      expect(changed.status).toBe(410);
    });

    it('returns status 404 for the erasure of an unknown user, and for a path ULID that is not valid', async () => {
      expect((await api('DELETE', `/users/${ulid()}`)).status).toBe(404);
      expect((await api('DELETE', '/users/not-a-ulid')).status).toBe(404);
    });
    ```

    `test/consumers/projections/UsersProjection.test.js`, at the end of `describe()`:

    ```js
    it('deletes the row of a forgotten user, and keeps the row of another aggregate type', async () => {
      const projection = new UsersProjection();
      const userUlid = ulid();
      const otherUlid = ulid();
      for (const aggregateUlid of [userUlid, otherUlid]) {
        await projection.handle(
          testEvent(new UserRegistered({ email: 'a@example.com' }), { aggregateUlid, version: 1 }),
        );
      }

      await projection.forget(userUlid, 'UserAggregateRoot');
      await projection.forget(otherUlid, 'OtherAggregateRoot');

      const readModel = env.USERS_READ_MODEL.getByName('global');
      expect(await readModel.getUser(userUlid)).toBeNull();
      expect(await readModel.getUser(otherUlid)).toEqual({
        ulid: otherUlid,
        email: 'a@example.com',
        name: null,
      });
    });
    ```

    If the project did not do [Add a column for a new state](add-a-migration.md#add-a-column-for-a-new-state), the read model has no column `name`. Then remove `name: null` from the expected row of this test.

    `test/read-models/UsersReadModel.test.js`, before the test "lists the users in pages, in ULID order":

    ```js
    it('deletes a user', async () => {
      const stub = newReadModel();
      const userUlid = ulid();
      await stub.addUser({ ulid: userUlid, email: 'a@example.com', version: 1 });

      await stub.deleteUser(userUlid);

      expect(await stub.getUser(userUlid)).toBeNull();
    });
    ```

12. Run `npm run fix` (D-82).
13. Run `npm run check`.

These rules of durable-events also apply to personal data:

- Never put secrets in an event, for example passwords, password hashes, or tokens.
- Put as little personal data in events as possible.
- If `forget()` throws a `ConsumerError`, repair the consumer. Then call `forget()` again.

The storage of each instance keeps a history of 30 days. The instance can restore its storage to a time in this history (point-in-time recovery). Thus an erased payload stays in this history for 30 days.
