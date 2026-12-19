# Guard against lost updates

Two end users can read the same aggregate, and then both send a change. The second change replaces the first change. The version check of `save()` does not stop this lost update.

This recipe uses the `ETag` and `If-Match` headers (D-73). The `GET` route gives the version in the `ETag` header. The end user sends this version in the `If-Match` header with each change.

A controller does not load an aggregate (D-21). Thus the `ETag` comes from the read model, and the command handler compares the versions (D-22). The example guards the API route `PUT /api/users/:ulid/email`.

This recipe needs the result of all recipes before it in the order list. If the project did not do some of these recipes, obey these rules:

- If the project did not do [Add a column for a new state](add-a-migration.md#add-a-column-for-a-new-state), remove `name` from steps 4, 9, 11, 12, and 13. In step 12, do not change the two tests of that part.
- If the project did not do [Erase personal data](erase-personal-data.md), do not change the tests of that recipe. Steps 11 and 12 name these tests.
- If the project has no route `PUT /api/users/:ulid/name` of [Add a route](add-a-route.md), do not add the third test of step 11.
- In step 12, always change the two tests of the kit.

1. This recipe adds two error codes (D-41): `PRECONDITION_FAILED` for status 412, and `PRECONDITION_REQUIRED` for status 428. Each of them is the property `code` of a plain Error, as the error code `NOT_FOUND` is. Add a case for each of the two error codes to the `switch` of `describeError()` in `src/http/router.js`. Add their statuses to `TITLES` in the same file (D-43). Then the problem response of the API router and the error page of the web router get the status.

   `src/http/router.js`, the object `TITLES`, with the statuses 412 and 428:

   ```js
   const TITLES = {
     202: 'Accepted',
     400: 'Bad Request',
     404: 'Not Found',
     409: 'Conflict',
     410: 'Gone',
     412: 'Precondition Failed',
     413: 'Content Too Large',
     428: 'Precondition Required',
     500: 'Internal Server Error',
   };
   ```

   In the `switch` of `describeError()`, change the comment of the error codes of the kit. Add the two cases after the case of `DOMAIN_RULE`:

   ```js
   // The four error codes of the kit (D-41). The detail is the text of the error.
   case 'NOT_FOUND':
     return { status: 404, code: 'NOT_FOUND', detail: error.message };
   case 'DOMAIN_RULE':
     return { status: 409, code: 'DOMAIN_RULE', detail: error.message };
   case 'PRECONDITION_FAILED':
     return { status: 412, code: 'PRECONDITION_FAILED', detail: error.message };
   case 'PRECONDITION_REQUIRED':
     return { status: 428, code: 'PRECONDITION_REQUIRED', detail: error.message };
   ```

   In `eslint.config.js`, add the two error codes to the third selector of `BASE_SYNTAX` (D-84). Else ESLint refuses them:

   ```js
   selector:
     "CallExpression[callee.object.name='Object'][callee.property.name='assign'][arguments.0.type='NewExpression'] > ObjectExpression > Property[key.name='code'][value.type='Literal']:not([value.value=/^(NOT_FOUND|DOMAIN_RULE|PRECONDITION_FAILED|PRECONDITION_REQUIRED)$/])",
   ```

2. Add the two error codes to `docs/decisions.md` and to `README.md` (D-41, D-43, D-110):
   - In the first sentence of D-41 of `docs/decisions.md`, change the number of error codes from two to four. Also add the two new error codes to this sentence. Add the two items below after the item of `DOMAIN_RULE`, with the same indentation.
   - In the table of D-43 of `docs/decisions.md`, add the row of `PRECONDITION_FAILED` after the row of `AGGREGATE_FORGOTTEN`. Add the row of `PRECONDITION_REQUIRED` after the row of `PAYLOAD_TOO_LARGE`. Then the rows stay in the order of the status.
   - In the table of the section "Status of each error" of `README.md`, add the two rows in the same places.
   - Some other sentences give the number or the names of the error codes of the kit. To find them, search `docs/decisions.md` and `README.md` for `DOMAIN_RULE` and for `two error codes`. These sentences are in the term "Error code", in D-41, and in D-43 of `docs/decisions.md`, and in the list below the table of `README.md`. Change each of these sentences, so that it agrees with the four error codes. One of these sentences, in D-41, also gives the statuses 404 and 409. Add the statuses 412 and 428 to this sentence.
   - Run `npm run fix`. Prettier aligns the columns of the tables.
   - Do not change the other decisions, for example the route table of D-45. Do not change the section History. `docs/decisions.md` records the kit (D-116).

   The items of D-41:

   ```md
   - `PRECONDITION_FAILED`: the version in the `If-Match` header is not the version of the resource (D-73). The response gets status 412.
   - `PRECONDITION_REQUIRED`: a request that changes the resource has no `If-Match` header (D-73). The response gets status 428.
   ```

   The two new rows of the two tables, with the header of the table of D-43:

   ```md
   | Error                   | Status | `code`                  |
   | ----------------------- | ------ | ----------------------- |
   | `PRECONDITION_FAILED`   | 412    | `PRECONDITION_FAILED`   |
   | `PRECONDITION_REQUIRED` | 428    | `PRECONDITION_REQUIRED` |
   ```

3. In the file of the controller, add a function that reads the version from the `If-Match` header. Do not export the function. A controller file can have a local function that is not an export (D-48). The kit has no helper file for the controllers. Without the header, the function throws an Error with the code `PRECONDITION_REQUIRED`. For a header that is not a version, the function throws an Error with the code `PRECONDITION_FAILED`. The rule for a weak `ETag` comes from the durable-events README, section "Lost updates".

   `src/http/controllers/api/users.js`, after the imports:

   ```js
   // Returns the version in the If-Match header (D-73). Without the header, this function throws an
   // Error with the code PRECONDITION_REQUIRED, and the response gets status 428. Cloudflare can make
   // an ETag weak, for example W/"3". The version is an exact number. Thus the weak form is also
   // correct here. This rule comes from the durable-events README, section "Lost updates". This
   // function is not an export. Only the controllers of this file use it (D-48).
   function ifMatchVersion(request) {
     const value = request.headers.get('If-Match');
     if (value === null) {
       throw Object.assign(new Error('The If-Match header is necessary.'), {
         code: 'PRECONDITION_REQUIRED',
       });
     }
     const match = /^(?:W\/)?"(\d+)"$/.exec(value);
     if (match === null) {
       throw Object.assign(new Error('The If-Match header does not match the resource.'), {
         code: 'PRECONDITION_FAILED',
       });
     }
     return Number(match[1]);
   }
   ```

4. Make the RPC method of the query return the version. A new property in a return value is compatible with the old code.

   `src/read-models/UsersReadModel.js`, the method `getUser()`. Replace the whole method:

   ```js
   // Returns one user and its version for GetUserHandler, or null for an unknown ULID. The version
   // is for the ETag header of GET /api/users/:ulid (D-73).
   /**
    * @param {string} ulid
    * @returns {(User & { version: number }) | null}
    */
   getUser(ulid) {
     const [user] = /** @type {(User & { version: number })[]} */ (
       this.ctx.storage.sql
         .exec('SELECT ulid, email, name, version FROM users WHERE ulid = ?', ulid)
         .toArray()
     );
     return user ?? null;
   }
   ```

5. Make sure that the projection writes the version of each event of the aggregate. If an event changes no column of the read model, write only its version with the version guard (D-56, D-73). Use the SQL of `putUserName()` without the column `name`. If the projection does not write the version of an event, the `ETag` is lower than the version of the aggregate. Then each change gets status 412. In the example, `addUser()` writes the version of each user event of the kit. `putUserName()` of [Add a column for a new state](add-a-migration.md#add-a-column-for-a-new-state) writes the version of the event of a name change: `UserNameChanged`, or `UserDisplayNameChanged` after [Change an event](change-an-event.md).
6. If the project is in production, make a first change with only these parts:
   - the new return value of `getUser()` of step 4
   - the test changes of step 12
   - the controller below.

   The controller removes the version from the body. Thus the body of the response stays the same. Tell the person to deploy this change before the change that uses the version (D-91).

   `src/http/controllers/api/users.js`, the function `getUserController()` of the first change:

   ```js
   // Returns one user: GET /api/users/:ulid (D-45). The read model also returns the version. The
   // next change gives the version in the ETag header (D-73). The read model has no row for a path
   // value that is not a ULID. Thus the response gets status 404 (D-35).
   export async function getUserController(request) {
     const user = /** @type {Record<string, unknown>} */ (
       await query(new GetUser({ userUlid: request.params.ulid }))
     );
     delete user.version;
     return Response.json(user);
   }
   ```

7. Give the version to the message of the command (D-33).

   `src/commands/ChangeUserEmail.js`:

   ```js
   // The command to change the email address of a user. The controller validated the email address
   // (D-30). The controller did not examine userUlid. load() refuses a value that is not a ULID
   // (D-35). expectedVersion is the version in the If-Match header of the request (D-73).
   export default class ChangeUserEmail {
     /** @param {{ userUlid: string, email: string, expectedVersion: number }} fields */
     constructor({ userUlid, email, expectedVersion }) {
       this.userUlid = userUlid;
       this.email = email;
       this.expectedVersion = expectedVersion;
     }
   }
   ```

8. In the command handler, compare the version of the aggregate with the version of the message. Call the method of the aggregate. Then call `save()` in a separate statement (D-22, D-52). If `save()` throws a `ConcurrencyError`, throw an Error with the code `PRECONDITION_FAILED`. Then the response also gets status 412 (durable-events README, section "Lost updates"). Write the full `throw` statement in each of the two places. Do not add a function for it.

   `src/commands/ChangeUserEmailHandler.js`:

   ```js
   // Loads a user, calls changeEmail(), and calls save(). The user records UserEmailChanged (D-22). If
   // another request changed the user after the end user read it, the handler throws an Error with
   // the code PRECONDITION_FAILED (D-73).
   import { ConcurrencyError } from 'durable-events';
   import UserAggregateRoot from '#/aggregates/UserAggregateRoot.js';

   export default class ChangeUserEmailHandler {
     /** @param {import('./ChangeUserEmail.js').default} message */
     async handle({ userUlid, email, expectedVersion }) {
       const user = await UserAggregateRoot.load(userUlid);
       // Version 0: changeEmail() throws an Error with the code NOT_FOUND (D-52).
       if (user.version !== 0 && user.version !== expectedVersion) {
         throw Object.assign(new Error('The user changed. Read the user again.'), {
           code: 'PRECONDITION_FAILED',
         });
       }
       user.changeEmail(email);
       try {
         await user.save();
       } catch (error) {
         // Another request changed the user between load() and save() (D-73).
         if (error instanceof ConcurrencyError) {
           throw Object.assign(new Error('The user changed. Read the user again.'), {
             code: 'PRECONDITION_FAILED',
           });
         }
         throw error;
       }
     }
   }
   ```

9. In the controller of the `GET` route, give the `ETag` header. In the controller of the `PUT` route, read the `If-Match` header. Call `ifMatchVersion()` before you validate the body. Thus a request without the `If-Match` header gets status 428, also if its body or its path ULID is not valid. The response of the `PUT` route has no `ETag`, because a command returns nothing (D-29). Thus the end user reads the user again before the next change.

   `src/http/controllers/api/users.js`, the functions `changeUserEmailController()` and `getUserController()`:

   ```js
   // Changes the email address of a user: PUT /api/users/:ulid/email (D-45). The request must have the
   // If-Match header with the ETag of the user (D-73). The controller does not examine the path ULID.
   // load() refuses a value that is not a ULID, and the response gets status 404 (D-35).
   export async function changeUserEmailController(request) {
     const expectedVersion = ifMatchVersion(request);
     const body = z.object({ email: z.email() }).parse(await request.json().catch(() => null));
     await command(
       new ChangeUserEmail({ userUlid: request.params.ulid, email: body.email, expectedVersion }),
     );
     return new Response(null, { status: 204 });
   }
   ```

   ```js
   // Returns one user: GET /api/users/:ulid (D-45). The ETag header contains the version of the user
   // (D-73). The read model has no row for a path value that is not a ULID. Thus the response gets
   // status 404 (D-35).
   export async function getUserController(request) {
     const { version, ...user } =
       /** @type {{ ulid: string, email: string, name: string | null, version: number }} */ (
         await query(new GetUser({ userUlid: request.params.ulid }))
       );
     return Response.json(user, { headers: { ETag: `"${version}"` } });
   }
   ```

10. Add the tests of the problem responses (D-86). Each test uses a fake Error with the error code, as the kit tests of the error codes `NOT_FOUND` and `DOMAIN_RULE` do.

    `test/http/router.test.js`, in `describe('toProblem')`, before the test of `ConcurrencyError`:

    ```js
    it('returns status 412 PRECONDITION_FAILED for an Error with the code PRECONDITION_FAILED', async () => {
      const { status, body } = await problemOf(
        Object.assign(new Error('The user changed.'), { code: 'PRECONDITION_FAILED' }),
      );

      expect(status).toBe(412);
      expect(body.code).toBe('PRECONDITION_FAILED');
      expect(body.detail).toBe('The user changed.');
    });

    it('returns status 428 PRECONDITION_REQUIRED for an Error with the code PRECONDITION_REQUIRED', async () => {
      const { status, body } = await problemOf(
        Object.assign(new Error('No If-Match.'), { code: 'PRECONDITION_REQUIRED' }),
      );

      expect(status).toBe(428);
      expect(body.code).toBe('PRECONDITION_REQUIRED');
      expect(body.detail).toBe('No If-Match.');
    });
    ```

11. Change the route tests. Each `PUT` of the email address now sends the `If-Match` header. The function `register()` is in step 7 of [Add a route](add-a-route.md).

    `test/http/controllers/api/users.test.js`, the function `api()`:

    ```js
    // Sends a request to the Worker, as an end user does (D-86).
    function api(method, path, body, headers = {}) {
      return exports.default.fetch(`https://example.com/api${path}`, {
        method,
        headers: { 'content-type': 'application/json', ...headers },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    }
    ```

    The test of the change, and two new tests after it:

    ```js
    it('changes the email address of a user', async () => {
      const userUlid = await register('a@example.com');
      const etag = (await api('GET', `/users/${userUlid}`)).headers.get('ETag');

      const changed = await api(
        'PUT',
        `/users/${userUlid}/email`,
        { email: 'b@example.com' },
        { 'If-Match': etag },
      );
      const read = await api('GET', `/users/${userUlid}`);

      expect(changed.status).toBe(204);
      expect(await read.json()).toEqual({ ulid: userUlid, email: 'b@example.com', name: null });
    });

    it('returns status 412 for an old ETag, and status 428 without If-Match', async () => {
      const userUlid = await register('a@example.com');
      const etag = (await api('GET', `/users/${userUlid}`)).headers.get('ETag');
      const ifMatch = { 'If-Match': etag };
      await api('PUT', `/users/${userUlid}/email`, { email: 'b@example.com' }, ifMatch);

      const old = await api('PUT', `/users/${userUlid}/email`, { email: 'c@example.com' }, ifMatch);
      const missing = await api('PUT', `/users/${userUlid}/email`, { email: 'c@example.com' });

      expect(etag).toBe('"1"');
      expect(old.status).toBe(412);
      expect(missing.status).toBe(428);
    });

    it('gives the version of the aggregate in the ETag, also after a change of the name', async () => {
      const userUlid = await register('a@example.com');
      await api('PUT', `/users/${userUlid}/name`, { name: 'Ada' });
      const etag = (await api('GET', `/users/${userUlid}`)).headers.get('ETag');

      const changed = await api(
        'PUT',
        `/users/${userUlid}/email`,
        { email: 'b@example.com' },
        { 'If-Match': etag },
      );

      expect(etag).toBe('"2"');
      expect(changed.status).toBe(204);
    });
    ```

    In the test "returns status 404 for a path ULID that is not valid, and for an unknown user", replace the two `expect()` calls of the `PUT` requests with this block. Without the header `If-Match`, the controller throws an Error with the code `PRECONDITION_REQUIRED` before the handler loads the user. Then each of the two requests gets status 428, not status 404:

    ```js
    for (const path of [`/users/${ulid()}/email`, '/users/not-a-ulid/email']) {
      const put = await api('PUT', path, { email: 'a@example.com' }, { 'If-Match': '"1"' });
      expect(put.status).toBe(404);
    }
    ```

    In the test "returns status 400 for a PUT body and a GET query string that are not valid", replace the `PUT` request with this request. Without the header `If-Match`, the controller throws an Error with the code `PRECONDITION_REQUIRED` before it validates the body:

    ```js
    const put = await api(
      'PUT',
      `/users/${ulid()}/email`,
      { email: 'not an email' },
      { 'If-Match': '"1"' },
    );
    ```

    In the test "returns status 400 for a PUT body that is not valid and a path value that is not a ULID", replace the request with this request, for the same reason:

    ```js
    const response = await api(
      'PUT',
      '/users/not-a-ulid/email',
      { email: 'not an email' },
      { 'If-Match': '"1"' },
    );
    ```

    In the test "returns status 400 for a PUT body that is not JSON", replace the request with this request, for the same reason:

    ```js
    const response = await exports.default.fetch(`https://example.com/api/users/${ulid()}/email`, {
      method: 'PUT',
      headers: { 'If-Match': '"1"' },
      body: 'not JSON',
    });
    ```

    In the test "erases the data of a user" of [Erase personal data](erase-personal-data.md), replace the `PUT` request with this request. Without the header `If-Match`, the controller throws an Error with the code `PRECONDITION_REQUIRED` before the handler loads the user. With the header, `load()` throws an error with the code `AGGREGATE_FORGOTTEN`, and the response gets status 410 (D-43):

    ```js
    const changed = await api(
      'PUT',
      `/users/${userUlid}/email`,
      { email: 'b@example.com' },
      { 'If-Match': '"1"' },
    );
    ```

12. Add the version to each expected result of `getUser()` in the tests. Change these tests. In each item, the first test is a test of the kit:
    - `test/read-models/UsersReadModel.test.js`: "keeps the row of the higher version" (`version: 2`), and "writes the name of a user, and keeps the name of the higher version" (`version: 3`) of [Add a column for a new state](add-a-migration.md#add-a-column-for-a-new-state).
    - `test/consumers/projections/UsersProjection.test.js`: "keeps the newer email address if an older event comes again" (`version: 2`), "keeps the newer name if the same event or an older event comes again" (`version: 3`), and "deletes the row of a forgotten user, and keeps the row of another aggregate type" (`version: 1`) of [Erase personal data](erase-personal-data.md).

    For example, in `test/consumers/projections/UsersProjection.test.js`:

    ```js
    expect(user).toEqual({ ulid: aggregateUlid, email: 'b@example.com', name: null, version: 2 });
    ```

13. Describe the `ETag` and `If-Match` headers in the section API of `README.md` (D-110).

    `README.md`, section API, the two rows in the table:

    ```md
    | `PUT /api/users/:ulid/email` | path `ulid`, body `{ email }`, header `If-Match` | `ChangeUserEmail` | 204 |
    ```

    ```md
    | `GET /api/users/:ulid` | path `ulid` | `GetUser` | 200 `{ ulid, email, name }`, header `ETag` |
    ```

    After the item about `name` in the list below the table. If the list has no item about `name`, put the new item after the item of `GET /api/users`:

    ```md
    - `PUT /api/users/:ulid/email`: the request must have the header `If-Match` with the `ETag` of `GET /api/users/:ulid` (D-73). Without `If-Match`, the response gets status 428, also if the body or the ULID in the path is not valid. If another request changed the user after the read, the response gets status 412. An `If-Match` header that is not a version, for example `If-Match: bad`, also gets status 412. The response has no `ETag`. Thus read the user again before the next change.
    ```

    `README.md`, section Architecture, the last line of the flow `GET /api/users/:ulid`:

    ```text
      -> 200 { "ulid": "...", "email": "...", "name": "..." }, header ETag: "<version>"
    ```

    `README.md`, section Quick start, step 5. A new user has the version 1. Thus its `ETag` is `"1"`:

    ````md
    5. Change the email address of the user. The header `If-Match` contains the `ETag` of the user (D-73):

       ```sh
       curl -i -X PUT http://localhost:5173/api/users/01KBY8Z3J5R7T9VWXYZ0123456/email \
         -H 'content-type: application/json' \
         -H 'If-Match: "1"' \
         -d '{"email":"b@example.com"}'
       ```

       The response gets status 204 and has no body.
    ````

    `README.md`, section Quick start, the last sentence of step 6:

    ```md
    The response gets status 200, the header `ETag: "2"`, and the body `{"ulid":"01KBY8Z3J5R7T9VWXYZ0123456","email":"b@example.com","name":null}`.
    ```

14. Run `npm run fix` (D-82).
15. Run `npm run check`.

A read model can contain old data after a response with a 2xx status (D-24). Then the `ETag` is old, and the next change gets status 412. The end user reads the resource again.
