# Add a route

A route is an HTTP method and a path, and the controller that itty-router calls for them (D-47). An API route has a path under `/api`. A web route has a path outside `/api` (D-40). The example adds two API routes: `PUT /api/users/:ulid/name` for the command `ChangeUserName`, and `GET /api/users/:ulid/workspace` for the query `GetWorkspace`. For a web route, do the part [Add a web route](#add-a-web-route). The order of the recipes adds no web route.

1. Put the controller in `src/http/controllers/api/`, in the file of its aggregate type, for example `src/http/controllers/api/users.js`. For a new aggregate type, make a new file, for example `src/http/controllers/api/workspaces.js` (D-47). Name the controller with the name of its message in lower camel case and `Controller`, for example `changeUserNameController` for `ChangeUserName` (D-47, D-50).
2. In the controller, do the steps of the [Checklist](../../AGENTS.md#routes) in their order (D-48). Put only ULIDs in the path. Put each other value in the query string or in the body (D-35). Write the `z.object()` of the body or of the query string inline, in the controller function (D-30).

   `src/http/controllers/api/users.js`, after the import of `ChangeUserEmail`:

   ```js
   import ChangeUserName from '#/commands/ChangeUserName.js';
   ```

   Before the comment of the function `getUserController()`:

   ```js
   // Changes the name of a user: PUT /api/users/:ulid/name. The response gets status 204 (D-49). The
   // controller does not examine the path ULID. load() refuses a value that is not a ULID. Then the
   // response gets status 404 (D-35).
   export async function changeUserNameController(request) {
     const body = z
       .object({ name: z.string().trim().min(1).max(100) })
       .parse(await request.json().catch(() => null));
     await command(new ChangeUserName({ userUlid: request.params.ulid, name: body.name }));
     return new Response(null, { status: 204 });
   }
   ```

   `src/http/controllers/api/workspaces.js`:

   ```js
   // The API controllers of the workspaces (D-47). A controller makes a message and dispatches the
   // message (D-21). A controller catches no error. The option catch of the API router gives the
   // status of each error (D-43).
   import { query } from '@otar/zeg';
   import GetWorkspace from '#/queries/GetWorkspace.js';

   // Returns the workspace of a user: GET /api/users/:ulid/workspace (D-48). The read model has no
   // row for a path value that is not a ULID. Thus the response gets status 404 (D-35).
   export async function getWorkspaceController(request) {
     return Response.json(await query(new GetWorkspace({ ownerUlid: request.params.ulid })));
   }
   ```

3. If two list queries use one path, select the query in the controller from the validated query string (D-46). For example, `GET /api/users?email=...` dispatches `ListUsersByEmail`, and `GET /api/users` dispatches `ListUsers`. In the order of the recipes, do not do this step.

   `ListUsersByEmail` is a list query (D-46). Its handler gets the stub with `readModel()` of `src/lib/durableObjects.js` (D-62, D-139). The RPC method compares the email address exactly. Thus it can use the index `users_email` of [Add a migration](add-a-migration.md). If the read model has no index on the column `email`, first do [Add a migration](add-a-migration.md). If the read model has the column `name` of [Add a column for a new state](add-a-migration.md#add-a-column-for-a-new-state), also select `name`.

   `src/queries/ListUsersByEmail.js`:

   ```js
   // The query to get one page of the users with an email address from UsersReadModel, in ULID order
   // (D-46).
   export default class ListUsersByEmail {
     /** @param {{ email: string, limit: number, after?: string }} fields */
     constructor({ email, limit, after }) {
       this.email = email;
       this.limit = limit;
       this.after = after;
     }
   }
   ```

   `src/queries/ListUsersByEmailHandler.js`:

   ```js
   // Reads one page of the users with an email address from the read model (D-23).
   import { env } from 'cloudflare:workers';
   import { readModel } from '#/lib/durableObjects.js';

   export default class ListUsersByEmailHandler {
     /** @param {import('./ListUsersByEmail.js').default} message */
     handle({ email, limit, after }) {
       return readModel(env.USERS_READ_MODEL).listUsersByEmail({ email, limit, after });
     }
   }
   ```

   `src/read-models/UsersReadModel.js`, after the method `listUsers()`:

   ```js
   // Returns one page of the users with an email address for ListUsersByEmailHandler, in ULID order
   // (D-46). The SQL compares the email address exactly. Thus it can use the index users_email.
   /**
    * @param {{ email: string, limit: number, after?: string }} page
    * @returns {{ users: User[], next: string | null }}
    */
   listUsersByEmail({ email, limit, after }) {
     const rows = /** @type {User[]} */ (
       this.ctx.storage.sql
         .exec(
           'SELECT ulid, email FROM users WHERE email = ? AND ulid > ? ORDER BY ulid LIMIT ?',
           email,
           after ?? '',
           limit + 1,
         )
         .toArray()
     );
     const users = rows.slice(0, limit);
     return { users, next: rows.length > limit ? users.at(-1).ulid : null };
   }
   ```

   `test/read-models/UsersReadModel.test.js`, at the end of `describe()`:

   ```js
   it('lists the users with an email address in pages, in ULID order', async () => {
     const stub = newReadModel();
     const ulids = [ulid(), ulid(), ulid()].sort();
     for (const userUlid of ulids) {
       await stub.addUser({ ulid: userUlid, email: 'a@example.com', version: 1 });
     }
     await stub.addUser({ ulid: ulid(), email: 'b@example.com', version: 1 });

     const first = await stub.listUsersByEmail({ email: 'a@example.com', limit: 2 });
     const second = await stub.listUsersByEmail({
       email: 'a@example.com',
       limit: 2,
       after: first.next,
     });
     const none = await stub.listUsersByEmail({ email: 'c@example.com', limit: 2 });

     expect(first.users.map((user) => user.ulid)).toEqual(ulids.slice(0, 2));
     expect(first.next).toBe(ulids[1]);
     expect(second.users.map((user) => user.ulid)).toEqual(ulids.slice(2));
     expect(second.next).toBeNull();
     expect(none).toEqual({ users: [], next: null });
   });
   ```

   `src/http/controllers/api/users.js`, after the import of `ListUsers`:

   ```js
   import ListUsersByEmail from '#/queries/ListUsersByEmail.js';
   ```

   The function `listUsersController()`. Replace the whole function:

   ```js
   // Returns one page of users: GET /api/users?limit=20&after=<ULID> (D-45, D-46). With the field
   // email in the query string, the controller dispatches ListUsersByEmail. A path contains only
   // ULIDs (D-35).
   export async function listUsersController(request) {
     const { limit, after, email } = z
       .object({
         limit: z.coerce.number().int().min(1).max(100).default(20),
         // z.ulid() also accepts small letters. The read model compares the bytes of the ULIDs. Thus
         // the schema accepts only capital letters (D-35).
         after: z.ulid().uppercase().optional(),
         email: z.email().optional(),
       })
       .parse(request.query);
     if (email !== undefined) {
       return Response.json(await query(new ListUsersByEmail({ email, limit, after })));
     }
     return Response.json(await query(new ListUsers({ limit, after })));
   }
   ```

   Change the row of `GET /api/users` in the section API of `README.md` (D-110):

   ```md
   | `GET /api/users` | query `limit`, `after`, `email?` | `ListUsers` or `ListUsersByEmail` | 200 `{ users, next }` |
   ```

   Add this sentence at the end of the item of `GET /api/users` in the list below the table:

   ```md
   With the field `email` in the query string, the response contains only the users with this email address (D-46).
   ```

   Add a route test for the lookup (D-46, D-86). All tests of the file use the instance `'global'`. Thus the email address contains a new ULID (D-89). The test registers the user with the function `register()` of the test file. If the test file has no function `register()`, first add the function of step 7.

   `test/http/controllers/api/users.test.js`, before the test "lists the users in pages":

   ```js
   it('finds the users with an email address', async () => {
     const email = `${ulid().toLowerCase()}@example.com`;
     const userUlid = await register(email);

     const found = await api('GET', `/users?email=${encodeURIComponent(email)}`);
     const none = await api('GET', `/users?email=${encodeURIComponent(`x${email}`)}`);
     const wrong = await api('GET', '/users?email=not-an-email');

     expect((await found.json()).users.map((user) => user.ulid)).toEqual([userUlid]);
     expect(none.status).toBe(200);
     expect((await none.json()).users).toEqual([]);
     expect(wrong.status).toBe(400);
   });
   ```

4. Add the route to `apiRoutes()` in `src/http/routes/api.js` (D-40, D-47). Give the route its name and its path with `named()` of `src/lib/routes.js` (D-141). The name contains `api.`, the noun of the path, a dot, and the action (D-50). Write the path without `/api`, because the API router has the base path `/api` (D-40). If two routes of the list can match the same path, register the route with the fixed path first (D-47).

   If the project has no file `src/http/routes/api.js`, first make it. The end of [Remove the example](remove-the-example.md) gives its code. In that code, do not use the controller and the route of the example. Add the import and the route of your controller as this step shows.

   `src/http/routes/api.js`, the import from `#/http/controllers/api/users.js`. Add `changeUserNameController` to it:

   ```js
   import {
     changeUserEmailController,
     changeUserNameController,
     getUserController,
     listUsersController,
     registerUserController,
   } from '#/http/controllers/api/users.js';
   ```

   After the import from `#/http/controllers/api/users.js`:

   ```js
   import { getWorkspaceController } from '#/http/controllers/api/workspaces.js';
   ```

   In `apiRoutes()`, after `router.put(named('api.users.email', '/users/:ulid/email'), changeUserEmailController);`:

   ```js
   router.put(named('api.users.name', '/users/:ulid/name'), changeUserNameController);
   ```

   At the end of `apiRoutes()`:

   ```js
   router.get(named('api.users.workspace', '/users/:ulid/workspace'), getWorkspaceController);
   ```

5. Add a row for the route to the table of the section API of `README.md` (D-110). The columns are Route, Input, Message, and Success. Put the row of `PUT /api/users/:ulid/name` after the row of `PUT /api/users/:ulid/email`. Put the row of `GET /api/users/:ulid/workspace` after the last row of an API route:

   ```md
   | `PUT /api/users/:ulid/name` | path `ulid`, body `{ name }` | `ChangeUserName` | 204 |
   ```

   ```md
   | `GET /api/users/:ulid/workspace` | path `ulid` | `GetWorkspace` | 200 `{ ulid, ownerUlid }` |
   ```

6. If a route changes the body of a response that exists, change the column Success of that route in the section API of `README.md` (D-110). Also change the responses of the route in the sections Quick start and Architecture of `README.md`.
7. Add route tests with `exports.default.fetch()` (D-86). Do a test of the success. If the route has a body or a query string, do a test of the status 400. If the route has a path ULID, do a test of the status 404 for an unknown aggregate. Also do a test of the status 404 for a path ULID that is not valid (D-35). If the route has a body, send a body that is valid in the two tests of the status 404. A body that is not valid gets status 400 before the handler loads the aggregate (D-35). Give the test file the name of the controller file, for example `test/http/controllers/api/workspaces.test.js` for `src/http/controllers/api/workspaces.js` (D-88).

   Register each user with the function `register()` of the test file. It returns the ULID that the controller made (D-34). If the test file has no function `register()`, add this function after the function `api()`:

   ```js
   // Registers a user and returns the ULID that the controller made (D-34).
   async function register(email) {
     const response = await api('POST', '/users', { email });
     return (await response.json()).ulid;
   }
   ```

   `test/http/controllers/api/users.test.js`, before the test "lists the users in pages":

   ```js
   it('changes the name of a user', async () => {
     const userUlid = await register('a@example.com');

     const changed = await api('PUT', `/users/${userUlid}/name`, { name: 'Ada' });
     const read = await api('GET', `/users/${userUlid}`);

     expect(changed.status).toBe(204);
     expect(await read.json()).toEqual({ ulid: userUlid, email: 'a@example.com', name: 'Ada' });
   });

   it('returns status 400 for an empty name, and status 404 for an unknown user and for a path ULID that is not valid', async () => {
     const userUlid = await register('a@example.com');

     expect((await api('PUT', `/users/${userUlid}/name`, { name: ' ' })).status).toBe(400);
     expect((await api('PUT', `/users/${ulid()}/name`, { name: 'Ada' })).status).toBe(404);
     expect((await api('PUT', '/users/not-a-ulid/name', { name: 'Ada' })).status).toBe(404);
   });
   ```

   `test/http/controllers/api/workspaces.test.js`. The file has its own functions `api()` and `register()`:

   ```js
   import { exports } from 'cloudflare:workers';
   import { ulid } from 'durable-events';
   import { describe, expect, it } from 'vitest';

   // Sends a request to the Worker, as an end user does (D-86).
   function api(method, path, body) {
     return exports.default.fetch(`https://example.com/api${path}`, {
       method,
       headers: { 'content-type': 'application/json' },
       body: body === undefined ? undefined : JSON.stringify(body),
     });
   }

   // Registers a user and returns the ULID that the controller made (D-34).
   async function register(email) {
     const response = await api('POST', '/users', { email });
     return (await response.json()).ulid;
   }

   describe('the workspace API routes', () => {
     it('returns the workspace of a new user', async () => {
       const userUlid = await register('a@example.com');

       const response = await api('GET', `/users/${userUlid}/workspace`);

       expect(response.status).toBe(200);
       expect(await response.json()).toEqual({ ulid: expect.any(String), ownerUlid: userUlid });
     });

     it('returns status 404 for an unknown user, and for a path ULID that is not valid', async () => {
       expect((await api('GET', `/users/${ulid()}/workspace`)).status).toBe(404);
       expect((await api('GET', '/users/not-a-ulid/workspace')).status).toBe(404);
     });
   });
   ```

8. Run `npm run fix` (D-82).
9. Run `npm run check`.

## Create an aggregate with a route

A create controller makes the ULID of the new aggregate with `ulid()` of durable-events. The request body has no ULID (D-34). The kit has no protection against a repeated create request. A repeated request makes a second aggregate with a new ULID (D-36). The route `POST /api/users` of the kit is the example. The code of this part is a copy of this kit code (D-112). The command of the route is in [Create an aggregate](add-a-command.md#create-an-aggregate).

1. In the controller, make the ULID with `ulid()`. Do not put a field `ulid` into the zod schema of the body (D-34). zod removes each unknown field. Thus a field `ulid` in the body changes nothing.
2. Return status 201 and the ULID (D-34). Do not catch a `ConsumerError` in the controller. After a `ConsumerError`, the router returns status 202 with the body `{ ulid }` (D-44). Thus the controller has no variable and no branch for this response.

   `src/http/controllers/api/users.js`, the imports of the create route and the function `registerUserController()`:

   ```js
   import { command } from '@otar/zeg';
   import { ulid } from 'durable-events';
   import { z } from 'zod';
   import RegisterUser from '#/commands/RegisterUser.js';

   // Registers a user: POST /api/users (D-45). The controller makes the ULID of the new user (D-34).
   export async function registerUserController(request) {
     // A body that is not JSON becomes null. Then zod refuses it, and the response gets status 400
     // (D-37).
     const body = z.object({ email: z.email() }).parse(await request.json().catch(() => null));
     const userUlid = ulid();
     await command(new RegisterUser({ userUlid, email: body.email }));
     return Response.json({ ulid: userUlid }, { status: 201 });
   }
   ```

   If the project has no file `src/http/routes/api.js`, make it with the code at the end of [Remove the example](remove-the-example.md). That code contains this route already. Else add the route to the file.

   `src/http/routes/api.js`, the import from `#/http/controllers/api/users.js`. If the file has this import already, add `registerUserController` to it:

   ```js
   import { registerUserController } from '#/http/controllers/api/users.js';
   ```

   In `apiRoutes()` (D-141):

   ```js
   router.post(named('api.users.store', '/users'), registerUserController);
   ```

3. Add the route to the table of the section API of `README.md`. Do step 5 of [Add a route](#add-a-route) (D-110).
4. Add the route tests (D-86). Register an aggregate and read it. Send two requests with the same data. Make sure that each response contains a new ULID (D-34, D-36). Also send a body that is not valid and a body that is not JSON.

   `test/http/controllers/api/users.test.js`:

   ```js
   import { exports } from 'cloudflare:workers';
   import { ulid } from 'durable-events';
   import { describe, expect, it } from 'vitest';

   // Sends a request to the Worker, as an end user does (D-86).
   function api(method, path, body) {
     return exports.default.fetch(`https://example.com/api${path}`, {
       method,
       headers: { 'content-type': 'application/json' },
       body: body === undefined ? undefined : JSON.stringify(body),
     });
   }

   describe('the user API routes', () => {
     it('registers a user and reads it', async () => {
       const created = await api('POST', '/users', { email: 'a@example.com' });
       expect(created.status).toBe(201);
       const { ulid: userUlid } = await created.json();

       const read = await api('GET', `/users/${userUlid}`);

       expect(read.status).toBe(200);
       expect(await read.json()).toEqual({ ulid: userUlid, email: 'a@example.com' });
     });

     it('makes a new ULID for each request, and ignores a ULID in the body', async () => {
       const bodyUlid = ulid();

       const first = await api('POST', '/users', { ulid: bodyUlid, email: 'a@example.com' });
       const second = await api('POST', '/users', { ulid: bodyUlid, email: 'a@example.com' });
       const firstUlid = (await first.json()).ulid;
       const secondUlid = (await second.json()).ulid;

       expect(first.status).toBe(201);
       expect(second.status).toBe(201);
       expect(firstUlid).not.toBe(bodyUlid);
       expect(secondUlid).not.toBe(firstUlid);
     });

     it('returns status 400 with the zod issues for a body that is not valid', async () => {
       const response = await api('POST', '/users', { email: 'not an email' });

       expect(response.status).toBe(400);
       expect(response.headers.get('content-type')).toBe('application/problem+json');
       const problem = await response.json();
       expect(problem.code).toBe('VALIDATION');
       expect(problem.errors[0].path).toEqual(['email']);
     });

     // The controller changes a body that is not JSON into null. Then zod refuses the null (D-37).
     it('returns status 400 for a body that is not JSON', async () => {
       const response = await exports.default.fetch('https://example.com/api/users', {
         method: 'POST',
         body: 'not JSON',
       });

       expect(response.status).toBe(400);
       const problem = await response.json();
       expect(problem.code).toBe('VALIDATION');
       expect(problem.errors).toHaveLength(1);
       expect(problem.errors[0]).toMatchObject({ path: [], code: 'invalid_type' });
     });
   });
   ```

   The test "registers a user and reads it" reads the user with `GET /api/users/:ulid`. If the project has no GET route for the aggregate, add the GET route first. See [Add a query](add-a-query.md). The test "makes a new ULID for each request, and ignores a ULID in the body" is the only test that sends a ULID in a body. The other tests register a user with the function `register()` of step 7 of [Add a route](#add-a-route).

5. Run `npm run fix` (D-82).
6. Run `npm run check`.

## Add a web route

A web route has a path outside `/api`. Its controller returns an HTML page, or a redirect after a change (D-40, D-48, D-136). An error of a web route gets an error page, not a problem response (D-42). The kit route `GET /users/:ulid` is the example. The project removed this route, but the recipe keeps it as the pattern (D-116, T-05). A page view of `src/views/pages/` makes the HTML of the page (D-140). The code of step 2 and of step 3 is the code of the kit, with the user of the layout of the project (T-04). The code of step 6 is a copy of lines of its kit test.

1. Put the controller in `src/http/controllers/web/`, in the file of its aggregate type, for example `src/http/controllers/web/users.js` (D-47). Name the controller as in step 1 of [Add a route](#add-a-route). An API controller and a web controller can have the same name, because the folder shows the kind (D-47).
2. Make the page view in `src/views/pages/`, for example `src/views/pages/user.js` (D-140). Name it with the name of the page and `Page`, for example `userPage()`. Give it all data in one object argument. Put the content into the layout `appLayout({ title, user }, content)` of `src/views/layouts/app.js`. `user` is `request.user` of the controller (T-04). Make the HTML with the tag `html`. The tag escapes each value in the template (D-128). Obey the rules of the checklist part [HTML pages](../../AGENTS.md#html-pages) (D-128, D-140):
   - Put a value in an attribute only inside quotes.
   - Do not put a value of an end user into a `script` element, a `style` element, or a comment. Do not use it as a tag name or as an attribute name.
   - Use `raw()` only for HTML that the code makes.
   - Use `html` only as the tag of a template literal.
   - Validate a URL value with zod.
   - Make the URL of each link and of each form with `route()` of `src/lib/routes.js` (D-141).
   - Put CSS and scripts in files in `public/`.

   `src/views/pages/user.js`:

   ```js
   // The page with the email address of a user: GET /users/:ulid (D-45, D-140).
   import { html } from '#/lib/html.js';
   import { appLayout } from '#/views/layouts/app.js';

   /** @param {{ user: import('#/views/layouts/app.js').LayoutUser, email: string }} data */
   export function userPage({ user, email }) {
     return appLayout(
       { title: 'User', user },
       html`<h1>User</h1>
         <p>Email address: ${email}</p>`,
     );
   }
   ```

3. In the controller, do the steps of the [Checklist](../../AGENTS.md#routes) in their order (D-48). Give the data of the page to the page view. Return the page with `htmlPage(page)` of `src/lib/html.js` (D-128, D-140). The controller makes no HTML. If `page` is a plain string, `htmlPage()` escapes it. Thus a string adds no HTML to the page.

   After a change, return `redirect()` of `src/lib/routes.js` with the name of the next route (D-136, D-141). An example is `redirect('users.show', { ulid: request.params.ulid })`.

   `src/http/controllers/web/users.js`:

   ```js
   // The web controllers of the users (D-45, D-47). A web controller gives the data of the page to a
   // page view of src/views/pages/, and returns the page with htmlPage() (D-48, D-140).
   import { query } from '@otar/zeg';
   import { htmlPage } from '#/lib/html.js';
   import GetUser from '#/queries/GetUser.js';
   import { userPage } from '#/views/pages/user.js';

   // Returns the page with the email address of a user: GET /users/:ulid (D-45).
   export async function getUserController(request) {
     const { email } = /** @type {{ ulid: string, email: string }} */ (
       await query(new GetUser({ userUlid: request.params.ulid }))
     );
     return htmlPage(userPage({ user: request.user, email }));
   }
   ```

4. Add the route to `webRoutes()` in `src/http/routes/web.js`, for example `router.get(named('users.show', '/users/:ulid'), getUserController);` (D-40, D-47). Give the route its name and its path with `named()` of `src/lib/routes.js` (D-141). The web router has no base path. Thus write the full path. Do not give the route the path of a file in `public/`, for example `/` (D-45, D-78). Import the controller with its import alias, for example `import { getUserController } from '#/http/controllers/web/users.js';` (D-127).

   If the project has no file `src/http/routes/web.js`, first make it. The end of [Remove the example](remove-the-example.md) gives its code. In that code, do not use the controller and the route of the example. Add the import and the route of your controller as this step shows.

5. Add a row for the route to the table of the section API of `README.md` (D-110). The row of `GET /users/:ulid` is the example.
6. Add the route tests in `test/http/controllers/web/`, for example `test/http/controllers/web/users.test.js` (D-86, D-88). Send each request with `exports.default.fetch()`, without `/api` in the path. Do the tests of step 7 of [Add a route](#add-a-route). Make sure that each response has the correct status. Make sure that each HTML page and each error page has the content type `text/html; charset=utf-8`. For an error, make sure that the page contains the status, for example `<h1>404 Not Found</h1>` (D-42). Do not compare markup across two lines (D-128). Also make sure that the page and the error page have the two headers of `htmlPage()` (D-86, D-128).

   `test/http/controllers/web/users.test.js`, the constant of the policy, before `describe()`:

   ```js
   // The Content-Security-Policy header of each page and of each error page.
   const policy = "default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
   ```

   In the test of the page and in the test of the error page:

   ```js
   expect(response.headers.get('content-security-policy')).toBe(policy);
   expect(response.headers.get('x-content-type-options')).toBe('nosniff');
   ```

7. Run `npm run fix` (D-82).
8. Run `npm run check`.
