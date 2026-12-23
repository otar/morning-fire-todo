# Remove the example

A project removes the example before it adds its own features. The example is the users feature, with its API routes and its web route (D-45, D-52). The recipe obeys the rules for the cron trigger and for empty glob outputs (D-79, D-122).

1. Do not change `docs/decisions.md`. It records the kit. It also records the decisions of the example (D-116). See [Read first](../../AGENTS.md#read-first).
2. Remove the files of the example:
   - all files in `src/commands/`, `src/queries/`, `src/aggregates/`, `src/events/`, `src/consumers/projections/`, `src/consumers/reactors/`, and `src/read-models/`
   - the folder `src/http/controllers/`, with `api/users.js` and `web/users.js`
   - the folder `src/http/routes/`, with `api.js` and `web.js`. A routes function without routes does not use its parameter `router`. Then ESLint fails with the rule `no-unused-vars` (D-83).
   - the page view `src/views/pages/user.js`
   - `test/aggregates/`, `test/consumers/projections/`, `test/consumers/reactors/`, `test/read-models/`, `test/http/controllers/`, and `test/index.test.js`.
3. Keep `src/lib/`, `src/middleware/`, `src/http/router.js`, the other files of `src/views/`, `test/setup.js`, `test/consumers/reactors.test.js`, `test/http/router.test.js`, `test/lib/`, `test/views/`, and `test/lint-fixtures/`. `src/lib/` contains the HTML helpers in `src/lib/html.js`, the stub helpers in `src/lib/durableObjects.js`, and the URL helpers in `src/lib/routes.js` (D-121, D-128, D-139, D-141). The router uses the layout, the error page, and the partial of `src/views/` (D-140). Also keep the entry `"#/*": "./src/*"` of the field `imports` of `package.json` (D-127).
4. If the project keeps no pair of a kind, remove the option of that kind from `Zeg()` (D-122). Zeg stops the Worker for a glob output with no files.
5. If the project keeps no consumer, remove the cron trigger and `scheduled()` (D-79). Step 2 removes the cron test. If the project keeps the cron trigger, add the cron test of step 9 of [Add a consumer](add-a-consumer.md) (D-86).
6. Remove the export of `UsersReadModel` from the Worker entry (D-61). Keep the two patterns of the consumer glob (D-123). A glob output with no files gives no consumer to durable-events.

   `src/index.js`, without pairs and without consumers:

   ```js
   // The Worker entry (D-120). It calls Zeg() and setupDurableEvents(), exports the Durable Object
   // classes, and handles the requests.
   import { Zeg } from '@otar/zeg';
   import { setupDurableEvents } from 'durable-events';
   import { router } from '#/http/router.js';
   import { background } from '#/middleware/background.js';
   import { logDispatch } from '#/middleware/logDispatch.js';
   import { traceDispatch } from '#/middleware/traceDispatch.js';

   // The project has no pairs now. Zeg stops the Worker for a glob output with no files (D-122). When
   // the project gets the first pair of a kind, add the option of that kind again.
   Zeg({
     middleware: [logDispatch, background, traceDispatch],
   });

   // durable-events needs the default export of each file (fact 3 of docs/decisions.md). The library
   // sorts the paths of the consumers. Thus each projection runs before each reactor (D-124).
   setupDurableEvents({
     events: import.meta.glob('./events/*.js', { eager: true, import: 'default' }),
     consumers: import.meta.glob(['./consumers/projections/*.js', './consumers/reactors/*.js'], {
       eager: true,
       import: 'default',
     }),
   });

   export { EventStore } from 'durable-events';

   export default {
     fetch(request) {
       return router.fetch(request);
     },
   };
   ```

7. In `src/http/router.js`, remove the imports of `apiRoutes` and `webRoutes`. Remove the calls `apiRoutes(apiRouter);` and `webRoutes(webRouter);` (D-40, D-47). Keep the API router, the web router, and the main router, with their options `catch` and `finally` (D-40). Then each path under `/api` still gets a 404 problem response, and each other path still gets a 404 error page.

   `src/http/router.js`, the first comment and the imports:

   ```js
   // The configuration of the routers (D-40). This file contains no route. Add the API routes to
   // routes/api.js, and the web routes to routes/web.js (D-47).
   import { ConcurrencyError, ConsumerError } from 'durable-events';
   import { Router } from 'itty-router';
   import { ZodError } from 'zod';
   import { htmlPage } from '#/lib/html.js';
   import { errorPage } from '#/views/pages/error.js';
   ```

   The routers at the end of the file. Keep the other parts of the file:

   ```js
   // The API router: the routes under /api. Each error gets a problem response. A ConsumerError gets
   // status 202 with the body { ulid } (D-40, D-44).
   const apiRouter = Router({
     base: '/api',
     catch: toProblem,
     // Router has no default 404. Without this function, the main router tries the web router.
     finally: [(response) => response ?? notFound()],
   });

   // The web router: each other path. Each error gets an error page. A ConsumerError gets a page of
   // the same form with status 202 (D-40, D-44). A file in public/ comes before the Worker. Thus the
   // web router gets only the paths that match no file (D-78).
   const webRouter = Router({
     catch: toErrorPage,
     // Router has no default 404. Without this function, the response gets status 500.
     finally: [(response) => response ?? notFoundPage()],
   });

   // The main router. It sends each request under /api to the API router, and each other request to
   // the web router (D-40). The pattern /api/* also matches the path /api.
   export const router = Router();
   router.all('/api/*', apiRouter.fetch);
   router.all('*', webRouter.fetch);
   ```

8. In `wrangler.jsonc`, remove the block `triggers` and its comment. Remove the binding `USERS_READ_MODEL` (D-61, D-79).
9. If you do not know if the project deployed `UsersReadModel`, ask the person (D-91). If the project deployed `UsersReadModel` before, replace its entry in `exports` with `"UsersReadModel": { "type": "durable-object", "state": "deleted" }`. The schema of Wrangler 4.171.0 calls this entry a tombstone that retires the namespace of a removed class.
10. If the project did not deploy `UsersReadModel`, remove its entry in `exports` (D-61).

    `wrangler.jsonc`, the blocks `durable_objects` and `exports` for a project that did not deploy `UsersReadModel`:

    ```jsonc
    "durable_objects": {
      "bindings": [{ "name": "EVENT_STORE", "class_name": "EventStore" }],
    },
    // Each Durable Object class of the Worker (D-61). Add a new class here, in "bindings", and as an export of src/index.js.
    "exports": {
      "EventStore": { "type": "durable-object", "storage": "sqlite" },
    },
    ```

11. Run `npm run fix`. It also writes `worker-configuration.d.ts` again (D-81).
12. Keep at least one test file (D-85). Without a test file, `vitest run` prints "No test files found, exiting with code 1", and the check script fails.
13. Keep `test/http/router.test.js`, `test/lib/durableObjects.test.js`, `test/lib/html.test.js`, `test/lib/routes.test.js`, and `test/views/layouts/app.test.js`. They do a test of `src/http/router.js`, of `src/lib/durableObjects.js`, of `src/lib/html.js`, of `src/lib/routes.js`, and of `src/views/layouts/app.js`. They do not use the example (D-86). Also keep `test/consumers/reactors.test.js`. Without reactors, it passes (D-59, D-88).
14. In the first paragraph of `public/index.html`, remove the sentence `The example also has a web page.` (D-78).
15. Change each place of `README.md` that names a removed file, folder, class, binding, controller, or route (D-110, D-116). The route name `users.show` is also such a name (D-141). If step 5 removed `scheduled()`, also change each place that names `scheduled()`. These places are in:
    - the introduction
    - the sections Quick start, Architecture, Folder layout, and API
    - the sections Admin calls, Enable traces, and Staging environment.

    If the project has a file, folder, class, binding, controller, or route of the same kind, use its name. Else remove the name. If the text has no meaning without the name, remove its sentence, list item, table row, or step. In the section Quick start, this removes steps 4 to 7, and the last sentence of the paragraph after them. In the section API, this removes the sentence that names the routes `POST /api/users` and `PUT /api/users/:ulid/email` in the item about the two meanings of status 202.

    Some places describe the example, but do not name a removed file, folder, class, binding, controller, or route. Change these places (D-110, D-116):

    - In the introduction, remove the words `the example, ` and the sentence `The example is the users feature (D-45).` Replace the sentence `The section [API](#api) gives its routes.` with `The section [API](#api) gives the routes.`
    - In the section Architecture, replace the flow of the example with the flow of a route of the project. If the project has no route, remove the flow and the sentence before it.
    - In the section Architecture, replace the code `await user.changeEmail(email).save();` with the same code of an aggregate of the project. If the project has no aggregate, remove the code and the words `, for example` before it.
    - If step 5 removed the cron trigger, remove the words ` or the cron trigger` in the section Architecture. In the section Staging environment, at the end of step 1, replace `` `exports`, `triggers`, and `observability` `` with `` `exports` and `observability` ``.
    - In the section API, replace `The example has these routes (D-45):` with `The project has these routes:`.
    - In the section Admin calls, remove the sentence `Thus a replay does not send the welcome emails again (D-57).` In the code block of `skip()`, remove the sentence `In the example, each aggregate is a user.`
    - Remove the section Limits of the example. It describes only the example.

    Keep the other text. Examples are the items about a path ULID, about a consumer error, and about the two headers of an HTML page in the section API. This text is true for each project.

16. In a code block of `README.md`, replace each removed class with a class of the same kind from the project. If the project has no class of that kind, remove the lines that use the removed class. Then remove each line that makes a value that only the removed lines use. An example is `const userUlid = ...` in the code block of `redeliver()`. If the `if` block of `skip()` then contains only a comment, remove the `if` block.
17. If the API table of `README.md` has no rows, keep its header row.
18. Do not change the section [Jobs of the libraries](../../AGENTS.md#jobs-of-the-libraries) of `AGENTS.md`. Do not change the recipe files in `docs/recipes/`. The flow and the recipes show the example as a pattern (D-116).
19. Run `npm run fix` (D-82).
20. Run `npm run check`.

After this recipe, the check script runs six test files: `test/consumers/reactors.test.js`, `test/http/router.test.js`, `test/lib/durableObjects.test.js`, `test/lib/html.test.js`, `test/lib/routes.test.js`, and `test/views/layouts/app.test.js`. To add the first feature, do the recipes [Add an event](add-an-event.md), [Add a command](add-a-command.md), and [Add a route](add-a-route.md). These recipes change the aggregate `UserAggregateRoot` of the example. For the first aggregate of the project, use the full files of [Add a consumer](add-a-consumer.md). These files are `WorkspaceAggregateRoot` in step 3 and its test in step 7. For a command and a route that make a new aggregate, use [Create an aggregate](add-a-command.md#create-an-aggregate) and [Create an aggregate with a route](add-a-route.md#create-an-aggregate-with-a-route).

When the project gets the first pair of a kind, add the option of that kind to `Zeg()` again (D-122). Give only the options of the kinds that have a pair. Also replace the comment above `Zeg()` with the comment of the kit (fact 3 of `docs/decisions.md`, D-123):

```js
// Zeg needs the glob output without the option "import" (fact 3 of docs/decisions.md). The glob
// patterns stay relative. They do not use the import aliases (D-123, D-127).
Zeg({
  commands: import.meta.glob('./commands/*.js', { eager: true }),
  queries: import.meta.glob('./queries/*.js', { eager: true }),
  middleware: [logDispatch, background, traceDispatch],
});
```

When the project gets the first API route, make the file `src/http/routes/api.js` again, with the function `apiRoutes()` (D-40, D-47). Then add its import and its call to `src/http/router.js`. The example is the create route of [Create an aggregate with a route](add-a-route.md#create-an-aggregate-with-a-route). For each other API route, do [Add a route](add-a-route.md).

`src/http/routes/api.js`:

```js
// The API routes (D-40, D-47). router.js calls this function with the API router, which has the
// base path /api. named() gives each route its name and its path (D-141). If two routes can match
// the same path, register the route with the fixed path first (D-47).
import { registerUserController } from '#/http/controllers/api/users.js';
import { named } from '#/lib/routes.js';

/** @param {import('itty-router').RouterType} router */
export function apiRoutes(router) {
  router.post(named('api.users.store', '/users'), registerUserController);
}
```

`src/http/router.js`, after the imports of the packages. The import aliases are in alphabetical order (D-127):

```js
import { apiRoutes } from '#/http/routes/api.js';
```

After the block of `apiRouter`:

```js
apiRoutes(apiRouter);
```

When the project gets the first web route, make the file `src/http/routes/web.js` again, with the function `webRoutes()` (D-40, D-47). Then add its import and its call to `src/http/router.js`. The example is the web route of [Add a web route](add-a-route.md#add-a-web-route).

`src/http/routes/web.js`:

```js
// The web routes: the paths outside /api (D-40, D-47). router.js calls this function with the web
// router. named() gives each route its name and its path (D-141). A file in public/ comes before the
// Worker. Thus a web route cannot use the path of a file in public/, for example / (D-45, D-78).
import { getUserController } from '#/http/controllers/web/users.js';
import { named } from '#/lib/routes.js';

/** @param {import('itty-router').RouterType} router */
export function webRoutes(router) {
  router.get(named('users.show', '/users/:ulid'), getUserController);
}
```

`src/http/router.js`, before the import of `#/lib/html.js` (D-127):

```js
import { webRoutes } from '#/http/routes/web.js';
```

After the block of `webRouter`:

```js
webRoutes(webRouter);
```

When the project makes `src/http/routes/` again, add the text of the kit about the routes and the controllers to `README.md` again (D-110). Give only the files and the folders that the project has.

`README.md`, section Architecture, at the end of the item that starts with `A route is an HTTP method`:

```md
`src/http/routes/api.js` contains the list of the API routes. `src/http/routes/web.js` contains the list of the web routes.
```

At the end of the item that starts with `A controller validates the input`:

```md
The API controllers are in `src/http/controllers/api/`, and the web controllers are in `src/http/controllers/web/`.
```

In the section Folder layout, after the line of `router.js`:

```text
    routes/           api.js and web.js: the lists of the routes
    controllers/      api/ and web/: the controllers of each aggregate type
```

When the project gets the first route, add a flow of this route to the section Architecture of `README.md` (D-110). Put the flow after the list of the files in `src/views/`, before the paragraph that starts with `Each method that a command handler calls returns the aggregate`. Put this sentence before the flow:

```md
The flow of a request in the project (D-27):
```

Give the flow the form of the flow in [Jobs of the libraries](../../AGENTS.md#jobs-of-the-libraries) of `AGENTS.md` (D-27). Use the names of the project. For a write route, also show the consumers that run in the same request.

The rules of `AGENTS.md`, the recipes in `docs/recipes/`, and the flow in [Jobs of the libraries](../../AGENTS.md#jobs-of-the-libraries) of `AGENTS.md` use the names of the example as patterns. Do not change these names (D-116).
