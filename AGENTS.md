# AGENTS.md

This file is for coding agents (D-111). `README.md` is for people (D-110). `CLAUDE.md` imports this file for Claude Code (D-115). The recipes are files in `docs/recipes/`. The section [Recipes](#recipes) gives a table of them (D-111).

## Read first

morning-fire is a starter kit for one Cloudflare Worker in JavaScript (D-01). The kit is a template repository. A project starts as a copy of the kit (D-06).

The kit contains a JSON API under `/api`, web routes outside `/api`, static assets from `public/`, the example, and tests (D-01). The example is the users feature: the aggregate `UserAggregateRoot`, its API routes, and its web route (D-45, D-52).

This project is morning-fire-todo, a copy of the kit. It is a todo app with HTML pages for people and a JSON API with API tokens. The project adds the authentication, the store `AuthStore`, the todos, and the pages. Its decisions are T-01 to T-08 in `docs/decisions.md`. The project removed the API routes of the users and the web route `GET /users/:ulid`. The rules and the recipes still use the names of the example as patterns (D-116, T-05).

The kit uses Vite with `@cloudflare/vite-plugin`, Zeg, zod, durable-events, durable-migrations, and itty-router (D-02). All source files and test files are `.js` files. TypeScript is only a tool for type checks (D-03, D-80).

#### Definition of done

The work of an agent is done only when the check script `npm run check` passes (D-82).

1. Before you report that the work is done, run `npm run check`.
2. If the check script fails, correct the cause. Then run `npm run check` again.
3. While the check script fails, do not report the work as done.

The check script runs ESLint, the format check, `wrangler types --check`, `tsc --noEmit`, the tests, and the build (D-82). See [Scripts](#scripts).

#### Reasons and terms

`docs/decisions.md` gives the reason for each rule in this file (D-116). An ID in parentheses, for example (D-22), refers to a decision in that file. An ID with `D-` is a decision of the kit. An ID with `T-` is a decision of this project. A fact number, for example fact 3, refers to the section Facts of that file.

- If you need the reason for a rule, read its decision in `docs/decisions.md`.
- To change a decision, change `docs/decisions.md` first. Then change the documents and the code that refer to it.
- In a project, `docs/decisions.md` records the kit (D-116). Change it only to add or change a rule, for example for a new error code (D-41, D-43).
- Give a new decision of this project the next `T-` ID. Do not give it a `D-` ID, because the kit uses these IDs for its own new decisions.
- The rules of this file, the recipes in `docs/recipes/`, and the flow in [Jobs of the libraries](#jobs-of-the-libraries) use the names of the example as patterns. When the project changes or removes the example, do not change these names (D-116).
- `README.md` describes the project. After each change, make sure that `README.md` agrees with the code (D-110, D-116).

This file uses the terms of `docs/decisions.md`, section Terms. Each item has one name:

- **Command:** only a Zeg command.
- **Script:** an npm script in `package.json`, for example `check`.
- **Shell command:** each other command line, for example `npx wrangler types`.
- **Check script:** `npm run check` (D-82).
- **Route:** an HTTP method and a path, and the controller that itty-router calls for them (D-47).
- **API route:** a route with a path under `/api`. Its controller returns JSON (D-40).
- **Web route:** a route with a path outside `/api`. Its controller returns an HTML page, or a redirect after a change (D-40, D-136).
- **Route name:** the name that `named()` of `src/lib/routes.js` gives to a route, for example `users.show` (D-141).
- **Controller:** the function that itty-router calls for a route. A controller validates the input, makes a message, and dispatches the message (D-48).
- **Authentication guard:** a function in the option `before` of the API router and of the web router. It makes sure that a request is authenticated before a controller runs. Its file is `src/http/guards/authentication.js` (D-121, D-135).
- **Admin controller:** a controller in the file `src/http/controllers/api/admin.js` that contains an admin call of durable-events, for example `replay()`. It makes no message. The kit has no admin controller (D-05, D-129).
- **Import alias:** an import path that starts with `#/`, for example `#/events/UserRegistered.js`. The prefix `#/` stands for the folder `src/`. The field `imports` of `package.json` defines it (D-127).
- **Worker entry:** `src/index.js` (D-120).
- **Read model:** the data that query handlers read. **Read-model class:** the SQLite Durable Object class that keeps one read model (D-60). **Read-model binding:** the binding of a read-model class in `wrangler.jsonc`, for example `USERS_READ_MODEL` (D-129).
- **Key of a read model or of a store:** the object that a caller gives to `readModel()` or to `store()`, for example `{ ownerUlid }`. The table `NAMES` of `src/lib/durableObjects.js` makes the name of the instance from it (D-139). This is not the Zeg term "key".
- **Layer:** a kind of file in `src/`, for example the controllers or the aggregates. Each row of the table `LAYERS` in `eslint.config.js` is one layer (D-129).
- **Self-test file:** a file in `test/lint-fixtures/`. Each line in it that breaks a rule of D-84, D-129, D-134, D-135, D-139, D-140, or D-141 has a disable comment (D-129).
- **Instance:** one Durable Object of a Durable Object class, with its own storage. An example is the instance `'global'` of `UsersReadModel` (D-62).
- **Version guard:** a condition of a read-model write. The write changes a row only if the version of the event is higher than the version in the row (D-56).
- **Projection:** a consumer that writes a read model. Its file is in `src/consumers/projections/` (D-124). **Reactor:** a consumer that dispatches a follow-up command. Its file is in `src/consumers/reactors/` (D-124).
- **Problem response:** a response in the form of RFC 9457, with the content type `application/problem+json` (D-42).
- **Error page:** a small HTML page with the status of an error. The web router returns it (D-42). After a `ConsumerError`, the web router returns a page of the same form with status 202 (D-44).
- **Error code:** the value of the property `code` of an error, for example `NOT_FOUND` or `INVALID_ULID`. The error codes of the kit are in D-41. The member `code` of a problem response is a different value (D-43).
- **Log line:** one entry in the log. Each log line of the kit code is one JSON object (D-77).
- **Email address:** the value of the field `email`. The word "email" means a message that a person gets.
- **Outside effect:** a change outside the event store, the read models, and the stores, for example an email or a call to a webhook.
- **Idempotency key:** a value in a command for an outside effect. The service of the outside effect does the work only one time for one idempotency key (D-28).
- **End user:** a person or a program that sends requests to the API of a project.
- **Store:** a SQLite Durable Object class in `src/stores/` that keeps data that must not be in an event, for example password hashes. The kit has no store (D-137). The project has one store: `AuthStore` (T-02).
- **Session:** a log-in of a person on the web. The session cookie contains the session token (T-02).
- **API token:** a token in the header `Authorization: Bearer <token>` of an API request. Each person has at most one API token (T-02).
- **View:** a function in `src/views/` that makes HTML with the tag `html`: a layout, a page view, or a partial (D-140).

## Scripts

| Script | Shell command | Description |
| --- | --- | --- |
| `dev` | `vite dev` | Starts the dev server (D-118). |
| `build` | `vite build` | Builds the Worker into `dist/`. The build does not minify, and it keeps the class names (D-76). |
| `preview` | `vite preview` | Runs the build output locally. Run `npm run build` first. |
| `deploy` | `vite build && wrangler deploy` | Builds and deploys the Worker. The deploy is a task for people. `README.md` gives the steps (D-04, D-91). |
| `test` | `vitest run` | Runs the tests in workerd (D-85). |
| `test:watch` | `vitest` | Runs the tests in workerd, and runs them again after each change of a file (D-82, D-85). In CI or without a terminal, Vitest runs the tests one time. Vitest also runs them one time for a coding agent that sets a known variable, for example `CLAUDECODE` or `AI_AGENT`. Else the script runs until you stop it. |
| `coverage` | `vitest run --coverage` | Writes a coverage report with Istanbul. The check script does not run it (D-87). |
| `lint` | `eslint --max-warnings 0 .` | Runs ESLint. One warning makes the script fail (D-84). |
| `format` | `prettier --write .` | Formats all files, also the Markdown files (D-119). |
| `format:check` | `prettier --check .` | Makes sure that all files have the Prettier layout (D-119). |
| `typecheck` | `tsc --noEmit -p jsconfig.json` | Does a type check of the JavaScript files with their JSDoc types (D-80). |
| `types` | `wrangler types` | Writes `worker-configuration.d.ts` from `wrangler.jsonc` (D-81). |
| `types:check` | `wrangler types --check` | Makes sure that `worker-configuration.d.ts` agrees with `wrangler.jsonc` and with the workerd version (D-81). |
| `fix` | `wrangler types && eslint --fix --fix-type problem,suggestion,layout . && prettier --write .` | Writes `worker-configuration.d.ts`, corrects the ESLint problems that ESLint can correct, and formats all files (D-81, D-82, D-83, D-119). It does not delete an unused disable comment (D-82, D-129). If ESLint finds an error that it cannot correct, the script stops before Prettier. |
| `check` | `npm run lint && npm run format:check && npm run types:check && npm run typecheck && npm run test && npm run build` | The check script (D-82). |

- After you write or change files, run `npm run fix` (D-82, D-83, D-119).
- `npm run fix` also writes `worker-configuration.d.ts` again. This step is necessary after a change of `wrangler.jsonc` and after an update of `wrangler` (D-81).
- Without the field `secrets` in `wrangler.jsonc`, `wrangler types` also reads a local `.dev.vars` or `.env` file (D-93). If `npm run fix` changes `worker-configuration.d.ts`, but `wrangler.jsonc` and the version of `wrangler` did not change, such a file is usually the cause. Then obey the section Secrets of `README.md` (D-81, D-93).
- To run one test file, give its path to Vitest, for example `npx vitest run test/aggregates/UserAggregateRoot.test.js`.

#### The dev server and vite preview

These facts and rules come from fact 18 of `docs/decisions.md` (D-118):

- `vite dev` prints the endpoints of the Local Explorer API.
- If only the npm process stops (`npm run dev`, `npm run preview`, `npx`, or `npm exec`), the Node.js process of Vite and the `workerd` process continue to run.
- To stop `vite dev` or `vite preview`, send SIGTERM to the process group, or to the Node.js process of Vite. For the process group, use `kill -TERM -<pgid>`.
- After a SIGKILL to the Node.js process of Vite, also stop the `workerd` process.

## Jobs of the libraries

Each library has one job (D-20):

| Library | Job |
| --- | --- |
| itty-router | Finds the route for a request: an API route under `/api`, or a web route. |
| zod | Validates the input of a route (D-30). |
| Zeg | Dispatches each write as a command and each read as a query. |
| durable-events | Keeps the events of the aggregates, and delivers new events to the consumers. |
| durable-migrations | Runs the migrations of each read-model class (D-63). |

The flow of a write and a read in the example (D-27):

```text
POST /api/users
  -> itty-router: router.js -> API router -> registerUserController
  -> zod validates the body
  -> ulid() makes the ULID of the new user (D-34)
  -> command(new RegisterUser({ userUlid, email }))
  -> Zeg middleware: logDispatch, background, traceDispatch
  -> RegisterUserHandler: UserAggregateRoot.start(userUlid).register(email).save()
       -> EventStore (Durable Object of durable-events) stores UserRegistered
       -> the consumers run in the same request:
            projections/UsersProjection   -> UsersReadModel (Durable Object with durable-migrations)
            reactors/WelcomeEmailReactor  -> command(new SendWelcomeEmail({ ... }))
  -> 201 { "ulid": "..." }

GET /api/users/:ulid
  -> itty-router: router.js -> API router -> getUserController
  -> query(new GetUser({ userUlid })) -> GetUserHandler -> UsersReadModel.getUser()
  -> 200 { "ulid": "...", "email": "..." }
```

Usually, the consumers run after `save()`, in the same request. After a consumer error, the next `save()` of the aggregate or the cron trigger delivers the events again. Thus, after a response with a 2xx status, a read model can still contain the old data (D-24).

## Checklist

Obey each line of this checklist in each change. The [Recipes](#recipes) apply these rules.

#### Worker entry

- Keep this order in the Worker entry: `Zeg()`, `setupDurableEvents()`, the class exports, and the default export (D-126).
- Give `Zeg()` the glob output without the option `import`: `import.meta.glob('./commands/*.js', { eager: true })` (fact 3).
- Give `setupDurableEvents()` the default exports: `import.meta.glob('./events/*.js', { eager: true, import: 'default' })` (fact 3).
- In `src/`, call `Zeg()` and `setupDurableEvents()` only in the Worker entry (D-120, D-126).
- In `fetch()`, give only the request to the main router of `src/http/router.js` (D-26, D-40, D-129).
- Use the router only in the form `router.fetch(request)`. Do not give the router a new name in the import (D-26, D-129).
- Give `fetch()` of the Worker entry one parameter with the name `request`. Give `scheduled()` one parameter or none (D-26, D-129).
- Do not use the object `arguments` in the Worker entry (D-26, D-129).
- Make the default export of the Worker entry an object literal in the form `export default { ... }`, as `src/index.js` does. Do not give this object a getter or a setter for `fetch` or `scheduled` (D-26, D-129).
- Export each Durable Object class by name from the Worker entry (D-61).
- For each Durable Object class, add an entry to `exports` and to `durable_objects.bindings` of `wrangler.jsonc` (D-61).
- Do not add the field `migrations` to `wrangler.jsonc`. The kit declares the Durable Object classes with `exports` (D-61).
- If the project has consumers, keep the cron trigger and `scheduled()` (D-79). If the project has consumers and `src/index.js` has no `scheduled()`, do step 9 of [Add a consumer](docs/recipes/add-a-consumer.md).
- If the project has no consumers, remove the cron trigger and `scheduled()`. Without consumers, `redeliver()` throws a `USAGE` error (D-79).

#### Folders and globs

- Keep one folder for each kind of file. `src/http/`, `src/consumers/`, and `src/views/` have one subfolder for each kind (D-120).
- The glob folders are `src/commands/`, `src/queries/`, `src/events/`, `src/consumers/projections/`, and `src/consumers/reactors/` (D-123).
- Use a glob only for the top level of its glob folder (`*.js`). Do not put a file in a subfolder of a glob folder (D-123).
- Keep the two patterns of the consumer glob in the Worker entry: `./consumers/projections/*.js` and `./consumers/reactors/*.js` (D-123).
- Keep the patterns of `import.meta.glob` relative. Keep the keys of a hand-written glob output relative (D-89, D-123).
- Put each projection in `src/consumers/projections/` and each reactor in `src/consumers/reactors/` (D-124). Do not put a file directly in `src/consumers/`. No glob reads it (D-123).
- Put only pairs in `src/commands/` and `src/queries/`: `X.js` and `XHandler.js` (D-121).
- Put the helpers in `src/lib/`. The kit has the HTML helpers in `src/lib/html.js`, the stub helpers in `src/lib/durableObjects.js`, and the URL helpers in `src/lib/routes.js` (D-121, D-128, D-139, D-141). The project also has the helpers of the authentication in `src/lib/auth.js` (T-02).
- Put each view in `src/views/layouts/`, `src/views/pages/`, or `src/views/partials/`. Do not put a file directly in `src/views/` or in a subfolder of these folders (D-129, D-140).
- Put each store in `src/stores/`. A store obeys the rules of a read-model class, and the row `store` of `LAYERS` examines it (D-129, D-137). Only the command handlers use the binding of a store. An authentication guard can also read a store (D-135). The table `NAMES` of `src/lib/durableObjects.js` is also an exception (D-139). Get the stub of a store with `store()` of the same file, for example `store(env.ACCOUNTS_STORE)`. For a store with one instance for each key, obey [Keys of read models and stores](#keys-of-read-models-and-stores) (D-137, D-139).
- The kit has no helpers for the controllers, no shared zod schemas, and no helper file for the errors or for the log lines (D-121).
- Put the Zeg middleware functions in `src/middleware/` (D-70).
- If the project keeps no pair in `src/commands/` or `src/queries/`, remove the option of that kind from `Zeg()` (D-122). Zeg stops the Worker for a glob output with no files.
- When the project gets the first pair of a kind, add the option of that kind to `Zeg()` again (D-122).
- Import a file of another folder with its import alias, for example `import UserRegistered from '#/events/UserRegistered.js';`. Use `./` only for a file in the same folder (D-127).
- In a view, import a view of the same folder also with its import alias, for example `#/views/partials/fieldErrors.js`. ESLint refuses `./` in a view (D-129, D-140).
- Obey this alias rule in the source files and in the test files. Also obey it for a file in a subfolder: `src/index.js` imports `#/http/router.js` (D-127).
- Obey the same alias rule in each JSDoc type. Also obey it in a dynamic `import()` of a test file. ESLint does not examine them (D-127). In `src/`, ESLint forbids a dynamic `import()` (D-129).
- Keep the two entries of the field `imports` of `package.json`: `"#/*": "./src/*"` and `"#test/*": "./test/*"`. A new folder in `src/` needs no new entry (D-127, T-06).
- Keep a test helper in the folder of its test. If a test helper is necessary for more than one test folder, put it in `test/`, and import it with the alias `#test/`. An example is `#test/session.js` (D-127, T-06).
- Write the imports in this order: the packages, the import aliases, and the files of the same folder. Put the import aliases in alphabetical order (D-127). The modules `cloudflare:workers` and `cloudflare:test` are in the group of the packages.

#### Layers

Each row of the table `LAYERS` in `eslint.config.js` is a layer: a kind of file in `src/`. A row gives the imports of its layer. ESLint reports an error for each other import (D-129). The sections below give the rules of each layer.

- Ask the person before you change the code of the layer rules in `eslint.config.js` (D-129). This code is:
  - the table `LAYERS`
  - each constant that a row of `LAYERS` uses, for example `CONTROLLER_SYNTAX`
  - each function and each block that makes the layer rules, for example `layerBlock()` and the block `kit/layer/none`.
- A new error code is the exception. Add it to `BASE_SYNTAX` with the steps for a new error code in [Errors and log lines](#errors-and-log-lines) (D-41, D-84).
- Put each new file of `src/` at a path that the files of a row of `LAYERS` match. ESLint reports an error for a file that is in no row (D-129).
- If a new file of `src/` matches no row, ask the person for its row. An example is a file in a new folder of `src/` (D-129).
- If a task needs a new import in a layer, for example a new package, ask the person (D-129).
- After the person approves a change of the code of the layer rules, also change the self-test files. Do this in the same change. Remove each self-test line that the changed layer rules permit, with its disable comment (D-129). If the change makes a self-test file in no row match a row, remove the comment on line 1. The approval of the change includes these deletions (D-129).
- If the person approves a new row, add a self-test file for it. Put the file in `test/lint-fixtures/`, at a path that the files of the row match. For example, put the self-test file of the authentication guard in `test/lint-fixtures/src/http/guards/` (D-129).
- In a self-test file, put only one forbidden name on each line that breaks a rule. Put a disable comment before each such line (D-129).
- For a self-test file in no row, put the comment `// eslint-disable-line no-restricted-syntax` on line 1. ESLint reports such a file on line 1 (D-129).
- If ESLint reports an unused disable comment in `test/lint-fixtures/`, `eslint.config.js` permits too much, for example in a row of `LAYERS`. Ask the person. Do not delete the comment without an approved change of the code of the layer rules (D-129).
- If ESLint reports an unused disable comment in another file of `test/`, delete the comment with an edit. Do not use `eslint --fix` for it (D-82).
- Do not import a handler. In a controller or a reactor, dispatch its message with `command()` or `query()` (D-25, D-129).
- Use a read-model binding only in a query handler and in a projection (D-21, D-23, D-124, D-129). The table `NAMES` of `src/lib/durableObjects.js` is the exception (D-139). ESLint reads these bindings from `wrangler.jsonc`.
- Do not use the binding of the event store. Only durable-events uses it (D-54, D-129).
- Use `env` only in the form `env.NAME`. Do not give `env` to a function or to a variable. Do not give `env` a new name in the import. Do not write `env[name]` (D-26, D-129). A read-model class is the exception: its constructor gives `env` to `super()` (D-129).
- Do not use `env.valueOf()`. It returns the object with all bindings (D-26, D-129).
- ESLint does not report `env` as an object key or as a name after a dot, for example `{ env: 'staging' }` and `body.env`. It reports the shorthand `{ env }` (D-129).
- ESLint also reports a parameter or a variable with the name `env`, also in a destructuring, for example `constructor({ appUlid, env })`. For a field with the name `env`, write `{ env: environment }` in the destructuring. In a read-model class, read the field with a dot, for example `app.env` (D-129).
- Do not use a dynamic `import()` in `src/`. Use `import.meta.glob` only in the Worker entry (D-123, D-129).
- Do not put an inline configuration comment in `src/`, for example `/* eslint-disable */`. ESLint ignores it and reports a warning (D-129).

#### Routes

- Put only the routers, the routes, the controllers, the problem responses, and the error-page responses in `src/http/` (D-121). If the project has authentication, put the authentication guard and the other access checks in `src/http/guards/` (D-121, D-135).
- Do not add a route to `src/http/router.js`. This file contains only the configuration of the routers (D-40).
- Add each API route to `apiRoutes()` in `src/http/routes/api.js`. Add each web route to `webRoutes()` in `src/http/routes/web.js` (D-40, D-47).
- In these two files, give each route its name and its path with `named()` of `src/lib/routes.js`. An example is `router.get(named('users.show', '/users/:ulid'), getUserController)`. ESLint refuses each other form of a path (D-129, D-141).
- Name a route with the noun of its path, a dot, and the action (D-50, D-141). The action is `index` for a list, `show` for one item, `store` for a create, and `destroy` for an erasure. For each other route, the action is the last part of the path, for example `email`.
- Start the name of an API route with `api.`, for example `api.users.store`. Write its path without `/api`. The API router has the base path `/api` (D-40, D-141).
- Give each name to only one route. If two routes get the same name, the Worker does not start (D-141). In `vite dev`, no error shows this mistake. The tests find it.
- In a controller and in a view, make the URL of a route with `route(name, params, query)` of `src/lib/routes.js`. For example, `route('users.show', { ulid })` gives `/users/<ULID>` (D-141).
- Put the values of the path into `params`. Put the fields of the query string into `query`. For a missing parameter and for an unknown field of `params`, `route()` throws an error (D-141).
- Give a field to `query` only if it has a value. For the value `null` or `undefined`, `route()` throws an error (D-141).
- Write each route name exactly. The type check does not find a wrong name. For a wrong name, `route()` throws an error, and the response gets status 500 (D-141).
- Call `route()` and `redirect()` only in a function. At the start of a module, the routes have no names, and `route()` throws an error (D-141).
- In the code of `src/`, write the path of a route only in the call of `named()` (D-141).
- Put each API controller in `src/http/controllers/api/`. Put each web controller in `src/http/controllers/web/` (D-47).
- Put the controllers of one aggregate type and one kind in one file, for example `src/http/controllers/api/users.js` and `src/http/controllers/web/users.js` (D-47).
- Name a controller with the name of its message in lower camel case and `Controller`, for example `registerUserController` (D-47, D-50). Use this rule for the API controllers and for the web controllers. The folder shows the kind (D-47).
- If two routes of one list can match the same path, register the route with the fixed path first. itty-router calls the first route that matches (D-47).
- Do not give a web route the path of a file in `public/`. A file in `public/` comes before the Worker (D-45, D-78). The project has no `public/index.html`. Thus `GET /` is a web route (T-01).
- Put only ULIDs in a path. Put each other value in the query string or in the body (D-35). Validate this value with zod (D-30).
- For a lookup by a field, use a list route with the field in the query string (D-35, D-46). An example is `GET /api/users?email=...` in step 3 of [Add a route](docs/recipes/add-a-route.md).
- If two list queries use one path, select the query in the controller from the validated query string (D-46). See [Add a route](docs/recipes/add-a-route.md).
- In each controller, do these steps in this order (D-48):
  1. If the path has a ULID, use `request.params.ulid`. Do not validate it in the controller (D-35). The path has no other values.
  2. If the route has a body, validate it with an inline `z.object()`: `z.object({ ... }).parse(await request.json().catch(() => null))` (D-30, D-37). If the route has a query string, validate it with an inline `z.object()` and `.parse(request.query)` (D-30).
  3. Make the message with `new`. Put all request data that the handler needs into the message (D-26, D-33). Write `request.params.ulid` inline in the message, with no local constant (D-48).
  4. For a write, call `command()`. For a read, call `query()`. Do not call both in one controller (D-135). Do not catch an error in the controller. The option `catch` of the router changes each error into a response (D-40, D-48).
  5. Return the response. An API controller returns JSON. A web controller gives the data of the page to a page view of `src/views/pages/`, and returns the page with `htmlPage()` of `src/lib/html.js`. An example is `htmlPage(userPage({ email }))` (D-48, D-128, D-140).
- In a web controller, validate a form with an inline `z.object()`: `z.object({ ... }).parse(await request.formData().then((form) => Object.fromEntries(form)).catch(() => null))` (D-136).
- Give each web route for a change the method `POST`. An HTML form cannot send `PUT` or `DELETE`. Thus give the route a path for its action, for example `POST /users/:ulid/email` (D-136).
- After a change in a web controller, return `redirect()` of `src/lib/routes.js` with the name of the next route. An example is `redirect('users.show', { ulid: request.params.ulid })`. The response gets status 303. This rule also applies to a web route for a create (D-34, D-49, D-136, D-141).
- The first three arguments of `redirect()` are the arguments of `route()`. The fourth argument contains more headers, for example `set-cookie` (D-136, D-141).
- For a redirect to a URL that is not a route, return `new Response(null, { status: 303, headers: { location: url } })`. Examples are a file of `public/` and a page of another site. `Response.redirect()` throws an error for a URL without an origin, for example `/` (D-141).
- After a change, return a page with status 200 only if the page shows a value one time. An example is a new token. Give such a page the header `cache-control: no-store` (D-136).
- Always write `.catch(() => null)` after `request.json()`. Without it, a body that is not JSON gets status 500. The ESLint rule `no-restricted-syntax` finds `request.json()` and `req.json()` without `.catch()` directly after it (D-37, D-84). For a parameter with another name, only a route test with a body that is not JSON finds this mistake.
- A different rule applies if the handler of a route does not load the aggregate of the path ULID and does not read its row. In the controller of such a route, call `isUlid()` of durable-events. If the value is not a ULID, throw an Error with the code `NOT_FOUND` (D-35). The kit has no such route.
- Do not load an aggregate in a controller (D-21).
- Do not read a read model in a controller (D-21).
- Do not read a read model before a command. A read model can contain old data (D-24, D-135). Put a rule that must always be true into the aggregate (D-52).
- Put a check that only helps the end user into the client. An example is a check of a used email address. The client sends a read request before the write request (D-135).
- Call `command()` and `query()` only in a controller function with `export` in its declaration. Its name ends in `Controller`. Do not call them in a local function or in a class. Also do not call them in a default export or in an exported object (D-47, D-135).
- Make each exported value with a name that ends in `Controller` a function (D-47, D-135).
- Do not call a second controller in a controller (D-135).
- Do not give `command` or `query` a new name in the import (D-135).
- Give each controller one parameter: the request. Do not use a rest parameter (D-26, D-135).
- For a write route that makes no new aggregate, return status 204 without a body (D-49). These routes are a `PUT` route, a `POST` route for an action, and a `DELETE` route.
- After a `ConsumerError` of a command, the API router returns status 202 with the body `{ ulid }`. The web router returns an HTML page with status 202 (D-44). Do not catch a `ConsumerError` in a controller of a route for end users.
- The body of the 202 response of an API route is always `{ ulid }`. If the 201 body of a create route has more fields, the 202 body does not have these fields (D-44).
- An admin call in a controller needs a row for the file `src/http/controllers/api/admin.js` in `LAYERS`. Ask the person (D-129, D-135).
- After the person approves the row, do the steps of the section "Admin calls" of `README.md` (D-04, D-73). These steps add the file `admin.js`, the row, and the self-test file. The last step is `npm run lint`.
- Do not run an admin call against a deployed Worker, for example in production or in staging. This run is a task for people (D-04, D-73). In `vite dev` and in the tests, you can run an admin call.
- In an admin controller, catch the `ConsumerError` (D-44). Write the errors of the admin call to the log. For a `ConsumerError`, write `error.toJSON()` (D-72). Then return your own response (D-44).
- Give each controller its own zod schema for the body and for the query string. Write the `z.object()` inline, in the controller function. In the `z.object()`, use the zod functions directly, for example `z.email()`. The kit has no shared zod schemas (D-30).
- For a create route, make the ULID of the new aggregate in the controller with `ulid()` of durable-events. Do not get the ULID from the body (D-34).
- For a create route, return status 201 and the ULID (D-34).
- The kit has no protection against a repeated create request. A repeated request makes a second aggregate. If a project needs this protection, ask the person (D-36).
- Validate a ULID in a body or in a query string with `z.ulid().uppercase()`. A ULID that is not valid then gets status 400 (D-35).
- Always add `.uppercase()` directly after `z.ulid()`. `z.ulid()` also accepts small letters. The ESLint rule `no-restricted-syntax` finds `z.ulid()` without `.uppercase()` directly after it (D-35, D-84).

#### HTML pages

The views in `src/views/` make the HTML of each page with the tag `html`. The web controllers and the router return the page with `htmlPage()` of `src/lib/html.js` (D-48, D-128, D-140). Obey these rules for each HTML page:

- Write the HTML of each page in a page view in `src/views/pages/`. Do not write HTML in a controller or in the router (D-140). In these files, ESLint refuses the import of `html` and `raw` from `#/lib/html.js`.
- In a page view, put the content into the layout `appLayout({ title, user }, content)` of `src/views/layouts/app.js`. `user` is `request.user` of the controller. The error pages also use the layout (D-140, T-04).
- Give a view all its data in one object argument. A layout gets the content as a second argument (D-140).
- In a view, import only `#/lib/html.js`, `#/lib/routes.js`, and other views. A view does not dispatch, and it uses no binding (D-129, D-140, D-141).
- In a controller and in the router, import only a page view. Do not import a layout or a partial (D-129, D-140).
- Put a part that more than one page can use into a partial in `src/views/partials/`. Keep a part of one page in its page view (D-140).
- Name a page view with the name of the page and `Page`, for example `userPage` in `src/views/pages/user.js`. Name a layout with its name and `Layout`, for example `appLayout`. Name a partial with a noun, for example `fieldErrors` (D-140).
- Give `htmlPage()` the page and the status: `htmlPage(page, status)`. It sets the status and the headers. The layout makes the document (D-128, D-140).
- Use HTML forms and links only. The pages have no script (D-136).
- Make the URL of each link and of each form with `route()`, for example `<a href="${route('users.show', { ulid })}">` (D-141). ESLint does not find the URL of a route as text. For a file in `public/`, write the URL as text, for example `/styles.css`.
- Put a value in an attribute only inside quotes (D-128).
- Do not put a value of an end user into a `script` element, a `style` element, or a comment. Do not use such a value as a tag name or as an attribute name (D-128).
- Use `raw()` only for HTML that the code makes. Never give a value of an end user to `raw()` (D-128).
- Use `html` only as the tag of a template literal. Do not call it as a function (D-128).
- Validate a URL value with zod. The tag `html` does not examine the scheme of a URL, for example `javascript:` (D-128).
- Put CSS and scripts in files in `public/`. If a project needs more sources, change the constant of the headers in `src/lib/html.js` (D-128).

The tag `html` escapes each value of a template. It does not escape the result of a second `html` template or of `raw()`. It joins the items of an array. It gives no text for the values `null`, `undefined`, and `false`. If the page is a plain string, `htmlPage()` escapes it. Thus a template without the tag shows its markup as text (D-128).

`htmlPage()` sets two headers on each HTML page and each error page: `content-security-policy` and `x-content-type-options`. The policy blocks each inline `script` element, each `style` element, each `style` attribute, and each file from another origin. The JSON responses and the static assets do not get these two headers. The kit has no file `public/_headers` (D-78, D-128).

#### Errors and log lines

- If a command or a query does not find its aggregate or row, throw an Error with the code `NOT_FOUND`. An example is `throw Object.assign(new Error('The user does not exist.'), { code: 'NOT_FOUND' });` (D-41).
- If a rule of the domain does not permit a command, throw an Error with the code `DOMAIN_RULE` (D-41).
- Give an error code of the kit only to an error with a text that an end user can read. The response shows this text in `detail` (D-41, D-43).
- Write each error code exactly. An error with a wrong error code, for example `NOT_FUOND`, gets status 500 (D-41). The ESLint rule `no-restricted-syntax` finds a wrong error code in the form `Object.assign(new Error('...'), { code: '...' })`. It does not find an error code in a variable (D-84).
- In a controller or a handler, throw the error. `toProblem()` in the option `catch` of the API router changes each error into a problem response. `toErrorPage()` in the option `catch` of the web router changes each error into an error page (D-40, D-42).
- A `ConsumerError` is the exception. `toProblem()` returns status 202 with the body `{ ulid }`, and `toErrorPage()` returns an HTML page with status 202 (D-44).
- If you add an error code, add a case for it to the `switch` of `describeError()` in `src/http/router.js` (D-43). If `TITLES` in the same file has no entry for its status, add the status and its HTTP status text. Then the problem response and the error page get the status.
- If you add an error code, add it to D-41 and to the table of D-43 in `docs/decisions.md` (D-41, D-43).
- If you add an error code, add it to the table of the section "Status of each error" of `README.md` (D-110).
- If you add an error code, add its test to `test/http/router.test.js` (D-86).
- If you add an error code, add it to the list of error codes in `eslint.config.js` (D-41, D-84). Else ESLint refuses the error code. The list is in the third selector of the constant `BASE_SYNTAX` in `eslint.config.js`.
- Do not add a branch for `SyntaxError` to `describeError()` (D-37).
- For status 500, do not put the text of the error into `detail` (D-43).
- In a request, write an error to the log only in `toProblem()` or in `toErrorPage()` (D-72). Do not write an error to the log in a controller. An admin controller is the exception.
- Also write an error to the log in these places (D-72):
  - the `background` middleware
  - the reactor of [Add a consumer](docs/recipes/add-a-consumer.md)
  - an admin controller.
- Write each log line as one JSON object with `console.log()`, `console.warn()`, or `console.error()` (D-77).
- Give each log line the field `message`, as the log lines of the kit do (D-77).
- If a log line contains the full error, write this expression: `JSON.parse(JSON.stringify(error ?? null, ['name', 'message', 'code', 'stack', 'cause']))` (D-72). Do not add a helper file for it.
- This expression throws an error in some cases, for example for a circular `cause`. The kit accepts this limit. Do not add a `try` block for it (D-72).
- `logDispatch` writes only the name and the code of the error (D-72). For an Error with an error code of the kit, the name is `Error`. Thus the code identifies the error.
- For a `ConsumerError`, write `error.toJSON()`. It has no payloads (D-44).

#### Authentication

- The kit has no authentication of end users, and no authentication guard (D-05, D-135). The project has both. The rules of the project are at the end of this section (T-02).
- If a project adds authentication, put it into one authentication guard (D-114, D-135). Ask the person before you add its row to `LAYERS` (D-129).
- Put the authentication guard in `src/http/guards/authentication.js`. Name its function `authenticationGuard()` (D-121, D-135).
- Use this row of `LAYERS` for the folder `src/http/guards/`. Also add `'#/http/guards/*.js'` to `imports` of the row `router` (D-129, D-135):

  ```js
  {
    name: 'authentication guard',
    files: ['src/http/guards/*.js'],
    imports: ['#/lib/durableObjects.js', '#/lib/routes.js'],
    packages: { 'cloudflare:workers': ['env'] },
  },
  ```

- Run the authentication guard in the option `before` of the API router and of the web router (D-135).
- In the authentication guard, refuse each request by default. Keep a list of the public routes (D-135).
- In the option `before`, `request.params` is empty. Thus compare the method and the path of the request with the list (D-135).
- If the path of a public route has no parameter, get this path for the list with `route()`, for example `route('sessions.store')`. Make this list in the function `authenticationGuard()`, not at the start of the module (D-135, D-141).
- In the authentication guard, you can read `env` and call `fetch()`, for example for a secret or a session store (D-135). Get the stub of a store with `store()`. If the store has one instance for each key, get the key from the request (D-137, D-139).
- In the authentication guard, do not call `command()` or `query()`. Also do not use a read-model binding in it (D-25, D-135).
- For a request that is not authenticated, throw an Error with a new error code. An example is `UNAUTHENTICATED` with status 401. Do the steps for a new error code in [Errors and log lines](#errors-and-log-lines) (D-41, D-135). RFC 9110 requires the header `WWW-Authenticate` in a 401 response.
- If the project has a session cookie, the authentication guard first examines the header `Origin` (D-135, D-136):
  - For each request with a method other than `GET` and `HEAD`, compare this header with the origin of `request.url`. This includes `/api` and the public routes, for example a log-in form.
  - If the two origins are different, refuse the request. A request without this header passes, for example from curl.
  - If a browser client on another origin must send requests, ask the person. This rule refuses its requests.
- If the project has a session cookie, give the cookie the attribute `SameSite=Lax`. This attribute does not stop a different subdomain of the same site (D-135, D-136).
- Put the ID of the end user on the request. In the controller, put this ID into the message (D-114). A handler gets no request (D-26).
- Put each other access check in `src/http/guards/`, for example the check of the admin role. Run it in the option `before`, after the authentication guard (D-135).
- On an admin route, refuse an end user that is not an admin. Throw an Error with a new error code, for example `FORBIDDEN` with status 403 (D-41, D-135).
- A file in `public/` comes before the Worker (D-78). The authentication guard does not examine a request for such a file. Do not put a private file in `public/` (D-135).
- Add the test file `test/http/guards/authentication.test.js`. With `exports.default.fetch()`, do a test of a public route, of a request without authentication, and of an authenticated request (D-86, D-135).
- In each route test of a route that is not public, send an authenticated request (D-86, D-135).
- The itty-router docs use the word "middleware" for a function in `before`. In the kit, "middleware" means only a Zeg middleware function (D-70, D-135).

The rules of the project (T-02, T-03):

- The row `authentication guard` of the project also imports `#/lib/auth.js`. The row `command handler` of the project also imports `#/lib/auth.js` (D-129).
- The public routes are `GET /signup`, `POST /signup`, `GET /login`, and `POST /login`. To add a public route, add its method and its `route()` to `publicRoutes` in `src/http/guards/authentication.js`.
- For a path under `/api`, the guard reads only the header `Authorization: Bearer <token>`. For each other path, it reads only the session cookie.
- The guard refuses a request from another origin with the error code `UNAUTHENTICATED` (D-136).
- The guard puts `{ ulid, email }` on `request.user`, and the hash of the token on `request.tokenHash`. In a controller, put `request.user.ulid` into the message (D-114).
- Keep each password hash, session, and API token only in the store `AuthStore`. Never put a password, a token, or a hash in an event or in a log line.
- In a controller, make a token with `newToken()` of `src/lib/auth.js`. Put only `await hashToken(token)` into the message.
- Hash a password only in a command handler, with `hashPassword()`. Compare a password only with `verifyPassword()`.
- `UNAUTHENTICATED` and `INVALID_CREDENTIALS` are the error codes of the authentication. Both give status 401. On the web, `UNAUTHENTICATED` gives status 303 to `/login` (T-03).

#### zod and itty-router

- Import zod only with the classic API: `import { z } from 'zod'` (D-32).
- Validate input only in the controllers. Messages and events have no zod schema (D-30, D-51).
- Do not validate a ULID in a path with zod. A `ZodError` gets status 400, but a path ULID that is not valid gets status 404 (D-35).
- For a write, `load()` throws an error with the code `INVALID_ULID` for such a path ULID. For a read, the query handler finds no row (D-35, D-43).
- Use the export `Router` of itty-router 5. Keep the base path `/api` of the API router (D-40).
- Keep the main router. It sends each request under `/api` to the API router, and each other request to the web router (D-40).
- Keep the options `catch` and `finally` of the API router and of the web router. `Router` has no default 404 (D-40).

#### Commands and queries

- Name a command with an imperative verb and a noun, for example `RegisterUser` (D-50).
- Name a query with `Get` or `List` and a noun, for example `GetUser` (D-50).
- For a lookup by a field, name the query with `List`, the noun, `By`, and the field, for example `ListUsersByEmail`. It is a list query (D-46, D-50).
- If a lookup by a field finds no row, return an empty list. The response then gets status 200 (D-46).
- Make a message class the default export of its file (D-39).
- Give a message class one constructor parameter: an object with named fields (D-33).
- Give the constructor of a message class a JSDoc `@param` with the type of each field (D-39).
- Make a handler class the default export of its file (D-39).
- Give the parameter `message` of `handle(message)` the JSDoc type of its message class (D-39). The message file is in the same folder. Thus the type uses `./`, for example `import('./GetUser.js').default` (D-127).
- In a handler, import `env` from `'cloudflare:workers'` for the bindings (D-26).
- In a command handler, do not use a read-model binding or the binding of the event store. A command handler can use each other binding, and it can call `fetch()` (D-54, D-129).
- Do not call `command()` or `query()` in a handler (D-25).
- In a command handler, load or start one aggregate. Call one method of the aggregate and `save()` in one chain (D-22, D-138):
  - For a new aggregate, write the chain from `start()`: `await UserAggregateRoot.start(userUlid).register(email).save();`
  - For a stored aggregate, load it in a separate statement: `const user = await UserAggregateRoot.load(userUlid);`. Then write `await user.changeEmail(email).save();`
- Do not call two methods of the aggregate in one chain. ESLint does not find this mistake (D-22, D-138).
- In a command handler, import only one aggregate class. ESLint refuses a second import from `#/aggregates/` (D-22, D-129).
- If the project erases the personal data of an end user, also delete the data of this end user in each store (D-73, D-137). If the store has one instance for each key, also obey [Keys of read models and stores](#keys-of-read-models-and-stores).
- Return nothing from a command handler (D-29).
- To change a second aggregate, let a reactor dispatch a second command (D-22, D-24).
- For an outside effect, write a command handler that uses no aggregate, as `SendWelcomeEmailHandler` does (D-22, D-58).
- If a command changes only a store, write a command handler that uses no aggregate (D-22, D-137).
- In the log line of an outside effect, give the ULID and the idempotency key. Do not give the email address (D-28).
- If a handler for an outside effect calls a service, give the idempotency key to the service (D-28).
- In a query handler, read only read models (D-23).
- Return only plain JSON values from a query handler (D-65).
- If a query handler for one row finds no row, throw an Error with the code `NOT_FOUND` (D-41).
- For a list query, return the rows in ULID order, with `limit` (20 by default, 100 at most), `after`, and `next` (D-46).
- For a list query, validate `limit` and `after` in the controller. Also give the default of `limit` in the controller. The handler and the RPC method use the values of the message (D-30, D-46).
- If the loss of the work after an error is not acceptable, do not use a background command (D-71).

#### Aggregates

- Name an aggregate class with a noun and `AggregateRoot`, for example `UserAggregateRoot` (D-50).
- Make the class extend `AggregateRoot` (D-125).
- Make the class the default export of its file in `src/aggregates/` (D-125).
- Make each aggregate method return the aggregate. Give the method the JSDoc `@returns {this}`. The command handler calls the method and `save()` in one chain (D-22, D-138).
- In an aggregate method, first make sure that the rules of the domain permit the change (D-52).
- If a method needs a stored aggregate and `version` is 0, throw an Error with the code `NOT_FOUND` (D-41, D-52). The getter `version` of `AggregateRoot` is 0 if the event store has no events for the ULID.
- If a state of the aggregate forbids the method, throw an Error with the code `DOMAIN_RULE` (D-41, D-52).
- If the method makes no change, return at once with `return this;`. Record nothing (D-52, D-138).
- Then return `this.recordThat(...)`. `recordThat()` returns the aggregate (D-52, D-138).
- Change the state only in `applyEvents()`. Keep `applyEvents()` synchronous (D-125).
- Keep each method of an aggregate synchronous. Do not use `async`, `await`, a promise, `fetch()`, or a timer in an aggregate (D-134).
- Import only events and `AggregateRoot` in an aggregate (D-129, D-134).
- In `applyEvents()`, use `switch (true)` with `instanceof` cases (D-80, D-125).
- Do not use these names for a field of an aggregate: `ulid`, `version`, `unsavedEvents`, `recordThat`, `save`, and `withMetadata` (D-125).
- To rename an aggregate class, add the old name to `static formerNames`. The class name is stored data (D-50).

#### Events

- Name an event with a noun and the past tense, for example `UserRegistered` (D-50).
- Put each event class in its own file in `src/events/` (D-120).
- Make the class the default export of its file (D-120).
- Give the class the name of the file (D-120).
- If the event has fields, give the class one constructor parameter: an object with named fields (D-38).
- If the event has no fields, give the class no constructor, for example `export default class UserDeactivated {}` (D-38).
- Use only JSON values in the fields of an event (D-51).
- Do not use the names `meta` and `constructor` for a field of an event (D-51).
- Do not put a check or a default value into the constructor of an event. durable-events does not run the constructor of a stored event (D-51).
- Do not give an event class a zod schema (D-51).
- To rename an event class or to change its fields, do the recipe [Change an event](docs/recipes/change-an-event.md) (D-50, D-73).

#### Consumers

- Name a projection with a noun and `Projection`, for example `UsersProjection.js`. Put the file in `src/consumers/projections/` (D-50, D-124).
- Name a reactor with a noun and `Reactor`, for example `WelcomeEmailReactor.js`. Put the file in `src/consumers/reactors/` (D-50, D-124).
- Do not put a number in the file name of a consumer. The folder of a consumer sets its order (D-50, D-124).
- Do not make a consumer depend on another consumer in the same folder (D-124).
- In a projection, write only the read model of the projection (D-124).
- In a reactor, use only the event. Do not read a read model (D-124).
- Make the class extend `EventConsumer` (D-80).
- Make the class the default export of its file (D-80).
- Give the parameter `event` of `handle(event)` the JSDoc type `import('durable-events').Recorded` (D-80).
- In a projection, write each row with a version guard (D-56).
- In a reactor, set `static replay = false` (D-57).
- In a reactor, give `event.meta.eventUlid` as the idempotency key (D-57).
- In a consumer, wait for each command that the consumer dispatches (D-59).
- Never dispatch a background command in a consumer (D-59, D-71). The test `test/consumers/reactors.test.js` finds a reactor that imports a background command (D-88).
- If an approved change of `LAYERS` permits a command in a projection, change `test/consumers/reactors.test.js` in the same change. Make it also read `src/consumers/projections/` (D-59, D-88).
- If a follow-up command saves a new aggregate, obey the recipe [Add a consumer](docs/recipes/add-a-consumer.md) (D-59).

The durable-events README puts numbers in the file names of the consumers. The kit does not use these numbers (D-124). The reason:

- durable-events sorts the paths of the consumer glob by character code. The path `./consumers/projections/` comes before the path `./consumers/reactors/`. Thus each projection runs before each reactor.
- In one folder, the consumers run in the order of their file names. A projection writes only its own read model, and a reactor uses only the event. Thus a consumer does not need another consumer of the same folder before it.

#### Read-model classes and migrations

- Name a read-model class with a plural noun and `ReadModel`, for example `UsersReadModel` (D-50).
- Do not give a store a class name that ends in `ReadModel` (D-137).
- Make the class extend `DurableObject` (D-60).
- Make the class a named export (D-61).
- Export the class again from the Worker entry (D-61).
- In the constructor, call `runMigrations()` inside `ctx.blockConcurrencyWhile()` (D-63).
- Do not catch an error from `runMigrations()` (D-63).
- Give the constructor of a read-model class the parameters `ctx` and `env` (D-25, D-129).
- In a read-model class, do not use `env`, `this.env`, `ctx.exports`, `this.ctx.exports`, or the object `arguments`. Give `env` only to `super()` (D-25, D-129).
- In a read-model file, make the read-model class the only class. For other code, use a function in the same file. ESLint examines the constructor of each class in the file (D-129).
- Return only plain JSON values from each RPC method (D-65).
- Give each RPC method a JSDoc `@param` and a JSDoc `@returns`. If the method returns nothing, write `@returns {void}` (D-66).
- Give the rows of `sql.exec()` a type with a JSDoc `@type` cast (D-66).
- Get a new stub for each call with `readModel()` of `src/lib/durableObjects.js`, for example `readModel(env.USERS_READ_MODEL)`. In `src/`, do not call `getByName()` in another file. ESLint refuses such a call. The row `stub helpers` of `LAYERS` permits it only in `src/lib/durableObjects.js` (D-62, D-129, D-139).
- Give `readModel()` a key only for a read model with one instance for each key. An example is `readModel(env.WORKSPACES_READ_MODEL, { ownerUlid })`. Obey [Keys of read models and stores](#keys-of-read-models-and-stores) (D-139).
- Write the migrations as one object literal in the call of `runMigrations()`, in the constructor (D-64). Do not make a migrations file.
- Give each migration a descriptive snake_case name, for example `create_users` (D-64).
- In the read-model test, keep the constant `migrationNames` with the name of each migration, in order. When you add a migration, add its name at the end (D-86).
- Obey all rules of the section [durable-migrations](#durable-migrations) (D-64).
- If a read model needs a new state of an aggregate, do the part [Add a column for a new state](docs/recipes/add-a-migration.md#add-a-column-for-a-new-state) of the recipe [Add a migration](docs/recipes/add-a-migration.md) (D-56, D-64).
- If a read model gives the `ETag`, write the version of each event of the aggregate into it (D-73).
- If an event changes no column of such a read model, write only its version, with the version guard (D-56, D-73).

#### Keys of read models and stores

By default, a read model and a store have one instance, `'global'` (D-62). The table `NAMES` of `src/lib/durableObjects.js` contains each read model and each store with one instance for each key. Write each entry in the array `ENTRIES` of this file. An entry contains the binding, and a function that makes the name of the instance from the key (D-139).

Each read model and the store of the project use the instance `'global'`. Thus `ENTRIES` has no entry (T-07).

These rules apply to read models and to stores (D-139):

- To add an entry for a read model, do the part [Give a read model a key](docs/recipes/add-a-read-model-class.md#give-a-read-model-a-key) of the recipe [Add a read-model class](docs/recipes/add-a-read-model-class.md). For a store, make the entry in the same form.
- As the second argument of `readModel()` and of `store()`, give an object with the key, for example `{ ownerUlid }`. Do not give a name.
- Do not use the character `:` in a part of a name. This character joins the parts of a name.
- Select a key with a value that never changes. If the value changes, the old row stays in the old instance.
- `tsc` does not find a wrong key. Write a test that uses the key.
- If two bindings have the same class, add an entry for each binding. `NAMES` compares the binding objects.
- Do not give the result of `jurisdiction()` to `readModel()` or to `store()` together with a key. `jurisdiction()` returns a new object, and `NAMES` has no entry for it.

These rules apply only to a read model (D-139):

- Make sure that each event of the projection and each query message contains the key. If the key is the ULID of the aggregate, use `event.meta.aggregateUlid` in the projection.
- A new or changed entry moves the data to new instances. Ask the person before you make this change. Tell the person to run `replay()` to fill the new instances (D-73, D-91).
- If the old data is personal, do not add or change the entry. The old instance keeps its data, and `readModel()` does not find it. Make a new read-model class with a new binding, an entry, and a new projection. After `replay()`, use the new read model in the query handlers. Then remove the old class with the state `deleted` in `exports`. The recipe part gives the steps.

These rules apply only to a store (D-137):

- CAUTION: Do not add or change the entry of a store that has data in production. `replay()` cannot fill a store, because its data is not in an event. The old data stays in the old instance, and the new instances are empty.
- Select the key of a store before the first deploy of the store to production.
- Make sure that each command message that uses the store contains the key. In an authentication guard, get the key from the request (D-135).
- If the store keeps personal data, use the ULID of the aggregate as the key. As an alternative, use a key that the state of the aggregate contains. Then the command handler that deletes the data finds the instance.
- In this command handler, get such a key from the state of the aggregate, after `load()`.

#### Middleware

- Keep this order of the middleware functions in `Zeg()`: `logDispatch`, `background`, `traceDispatch` (D-70).
- If a test calls `Zeg()` and needs the middleware functions, give the three functions again (D-89).

#### Static assets

- If you add, change, or remove a route, change the section API of `README.md` (D-110). Obey this rule for an API route and for a web route (D-45).
- If a route changes the body of a response that exists, change the column Success of that route (D-110). This column is in the section API of `README.md`.
- If a change makes a request or a response in `README.md` false, change it. Examples are in the sections Quick start and Architecture (D-110, D-116).
- Do not add a table of the routes to `public/index.html`. The section API of `README.md` is the only table of the routes in the documents (D-78).

#### Tests

- Put the tests in `test/`, with the same folders as `src/` (D-85).
- Do not put a test in `test/lint-fixtures/`. This folder contains only the self-test files of ESLint. Vitest does not run them, and `jsconfig.json` excludes them from `tsc` (D-85, D-129).
- Give a test file the name of its source file and the extension `.test.js` (D-88). The exception is `test/consumers/reactors.test.js`. It has no source file. Keep it (D-59, D-88).
- Write the tests of each part as this table shows (D-86):

  | Part | File | Method |
  | --- | --- | --- |
  | Aggregate | `test/aggregates/<Aggregate>.test.js` | `fromHistory()`, then a method, then its return value, `unsavedEvents`, or the code of the error (D-138) |
  | Consumer | `test/consumers/projections/<Name>.test.js` or `test/consumers/reactors/<Name>.test.js` | `testEvent()`, then `handle()` |
  | Read-model class | `test/read-models/<Class>.test.js` | A new instance for each test. The names in `_migrations` agree with the constant `migrationNames` of the test file. Each RPC method has a test. |
  | Store | `test/stores/<Class>.test.js` | The same method as for a read-model class (D-137). |
  | Route | `test/http/controllers/api/<file>.test.js` or `test/http/controllers/web/<file>.test.js` | `exports.default.fetch()` from `'cloudflare:workers'` |
  | Problem response | `test/http/router.test.js` | `toProblem()` with a fake error, then the status, the `code`, and the members of the problem response. For a `ConsumerError`: status 202 and the body `{ ulid }`. |
  | Error page | `test/http/router.test.js` | `toErrorPage()` with a fake error, then the status, the content type, the two headers of `htmlPage()`, and the text of the page. For a `ConsumerError`: the page with status 202. |
  | Authentication guard | `test/http/guards/authentication.test.js` | `exports.default.fetch()` from `'cloudflare:workers'`: a public route, a request without authentication, and an authenticated request. The kit has no authentication guard (D-135). The project has this test (T-02). |
  | Cron | `test/index.test.js` | `exports.default.scheduled()` from `'cloudflare:workers'` |
  | Layout | `test/views/layouts/<name>.test.js` | The layout with data, then the text of the result. The route tests and the tests of `toErrorPage()` examine the pages and the partials (D-140). |

- If the project has no cron trigger, remove the cron test (D-79).
- In a route test, do a test of the success. If the route has a body or a query string, do a test of the status 400 (D-86).
- If the route has a path ULID, do a test of the status 404 for an unknown aggregate (D-86). Also do a test of the status 404 for a path ULID that is not valid (D-35).
- If the route has a path ULID and a body, send a body that is valid in these two tests. A body that is not valid gets status 400 before the handler loads the aggregate (D-35, D-86).
- In a web route test, examine the two headers of `htmlPage()` on the page and on the error page (D-86, D-128).
- In a route test, get an authenticated user with `newSession()` of `#test/session.js`. It returns the session cookie and the header `Authorization` (T-06).
- In a web route test for a change, give the option `redirect: 'manual'` to `exports.default.fetch()`. Then the test reads the status 303 and the header `location` (D-136).
- In a route test, write each path as text. Do not use `route()` in it. Then the test finds a wrong path in a routes file (D-86, D-141).
- In a test of an HTML page, do not compare markup across two lines (D-128).
- For a new aggregate, start the aggregate test with `fromHistory()` and no events, not with `start()` (D-86).
- In an aggregate test, compare the code of an error: `toThrow(expect.objectContaining({ code: 'NOT_FOUND' }))` (D-86).
- In an aggregate test, make sure that each method returns the aggregate, for example `expect(user.register(email)).toBe(user)` (D-138).
- In a read-model test, get a new instance for each test with `getByName(ulid())` (D-86).
- In a read-model test, compare the names in `_migrations` with the constant `migrationNames` (D-86).
- If a test writes to the instance `'global'`, use keys that only this test uses, for example new ULIDs. All tests of one file share the storage (D-89).
- For each error of the table of D-43, keep a test in `test/http/router.test.js` (D-86).
- If a test file calls `Zeg()`, put the tests that use the real handlers before this call (D-89).
- Do not use `vi.resetModules()` (D-89).
- If TypeScript refuses a JSDoc cast, cast first to `unknown`, as the cron test does (D-86).
- Keep at least one test file (D-85). Without a test file, `vitest run` exits with code 1, and the check script fails.
- Use `@cloudflare/vitest-plugin`. Do not use `@cloudflare/vitest-pool-workers` (D-16, D-85).

`test/setup.js` imports `'cloudflare:test'`. Thus the Worker entry runs before the tests of each file, and it calls `Zeg()` and `setupDurableEvents()` (D-88). Each test file gets its own module state and its own storage (D-89).

#### Types, lint, and format

- Write JSDoc types. `jsconfig.json` sets `checkJs` to `true` and `strict` to `false` (D-80).
- Do not edit `worker-configuration.d.ts` by hand. Run `npm run fix` (D-81).
- Put braces around the body of each `if`, `else`, `for`, `while`, and `do` statement. The ESLint rule `curly` is `all` (D-83).
- Keep the ESLint rule `sort-keys` off (D-83).
- Correct each ESLint warning. One warning makes the check script fail (D-84).
- ESLint forbids an import that starts with `../` and an import of the form `./folder/file.js` (D-84, D-127). Use the import alias.
- In each file, the ESLint rule `no-restricted-syntax` finds six mistakes (D-84). The constant `BASE_SYNTAX` in `eslint.config.js` contains their selectors. Each selector finds only the usual form of its mistake. The six mistakes are:
  - `request.json()` or `req.json()` without `.catch()` directly after it
  - `z.ulid()` or `z.string().ulid()` without `.uppercase()` directly after it
  - a wrong error code
  - a subclass of `EventStore`
  - `vi.resetModules` or `vitest.resetModules`
  - a call of `html()` as a function.
- Do not run `eslint --fix` without the option `--fix-type problem,suggestion,layout`. Without this option, ESLint deletes each unused disable comment. Thus it hides a rule that permits too much. Use `npm run fix` (D-82, D-129).
- Use the Prettier layout of `.prettierrc.json`: a line width of 100, single quotes, and trailing commas (D-83).
- Accept the layout that Prettier gives to a template with the tag `html` (D-128).
- Write the code comments and the documents in ASD-STE100 Simplified Technical English (D-117). The section "Why Morning Fire?" of `README.md` is the exception. Do not rewrite it (D-117).
- In a code comment, give the D-ID of the rule that the code obeys (D-117).

#### Deploys

- Do not deploy the Worker. The deploy is a task for people (D-04, D-91).
- If you do not know if the project is in production, ask the person (D-91).
- If the project is in production and a change needs two deploys, make two changes. Tell the person to deploy the first change before the second change (D-91).
- If a change needs `replay()`, tell the person to run it (D-73, D-91).
- If the project is in production, put the projection case in the change that records the new event. An earlier change is also correct (D-91).
- If old events must fill a new column of a read model, tell the person about a limit of `replay()`. `replay()` cannot fill a row that has a higher version than the event (D-56). Ask the person what to do (D-91).

#### Dependencies

- Give each dependency an exact version, without `^` or `~` (D-12).
- Get the three libraries only as git dependencies with a full commit SHA (D-10).
- To update a dependency, obey the steps in `README.md`, section "Update a dependency" (D-17).
- Change `package-lock.json` only with npm 10, for example `npx npm@10 install`. Then `npm ci` works with npm 10 and with npm 11 (D-12).

## Recipes

Each recipe gives the steps and the code for one task (D-112). Each recipe is a file in `docs/recipes/` (D-111). Before you do a task of this table, read its recipe file. The code of a recipe obeys the [Checklist](#checklist). For a new file, a recipe gives the full file. For a changed file, it gives each new or changed part and its place in the file.

| Task | Recipe file |
| --- | --- |
| Add a command. Also: a command that makes a new aggregate. | [add-a-command.md](docs/recipes/add-a-command.md) |
| Add a query. | [add-a-query.md](docs/recipes/add-a-query.md) |
| Add an event. | [add-an-event.md](docs/recipes/add-an-event.md) |
| Add a projection or a reactor. | [add-a-consumer.md](docs/recipes/add-a-consumer.md) |
| Add a read-model class. Also: give a read model a key. | [add-a-read-model-class.md](docs/recipes/add-a-read-model-class.md) |
| Add a migration. Also: add a column for a new state. | [add-a-migration.md](docs/recipes/add-a-migration.md) |
| Add an API route or a web route. Also: a route that makes a new aggregate. | [add-a-route.md](docs/recipes/add-a-route.md) |
| Rename an event class, or change its fields. | [change-an-event.md](docs/recipes/change-an-event.md) |
| Stop lost updates with the `ETag` and `If-Match` headers. | [guard-against-lost-updates.md](docs/recipes/guard-against-lost-updates.md) |
| Remove the example. | [remove-the-example.md](docs/recipes/remove-the-example.md) |

The recipes use one example. Each user gets a name, and each new user gets a workspace. A project uses its own names.

To apply all recipes of the example, use this order. Then the check script passes after the last recipe:

1. [Add an event](docs/recipes/add-an-event.md)
2. [Add a command](docs/recipes/add-a-command.md)
3. [Add a consumer](docs/recipes/add-a-consumer.md)
4. [Add a read-model class](docs/recipes/add-a-read-model-class.md)
5. [Add a query](docs/recipes/add-a-query.md)
6. [Add a migration](docs/recipes/add-a-migration.md), with the example [Add a column for a new state](docs/recipes/add-a-migration.md#add-a-column-for-a-new-state)
7. [Add a route](docs/recipes/add-a-route.md)
8. [Change an event](docs/recipes/change-an-event.md)
9. [Guard against lost updates](docs/recipes/guard-against-lost-updates.md)

The order is fixed. Each recipe needs the result of the recipes before it in the list. In this order, do not do these steps:

- In [Add an event](docs/recipes/add-an-event.md), do not do the step for the projection. [Add a column for a new state](docs/recipes/add-a-migration.md#add-a-column-for-a-new-state) at position 6 adds the case to the projection.
- In [Add a command](docs/recipes/add-a-command.md) and in [Add a query](docs/recipes/add-a-query.md), do not do the step for the route. [Add a route](docs/recipes/add-a-route.md) at position 7 adds the two routes.
- In [Add a route](docs/recipes/add-a-route.md), do not do step 3. The example of this order has no lookup by email address.
- Do not do the part [Give a read model a key](docs/recipes/add-a-read-model-class.md#give-a-read-model-a-key). In this order, `WorkspacesReadModel` has the instance `'global'`.
- Do not do the parts [Create an aggregate](docs/recipes/add-a-command.md#create-an-aggregate) and [Create an aggregate with a route](docs/recipes/add-a-route.md#create-an-aggregate-with-a-route). They show code that the kit has already.

If you apply a recipe alone, do all its steps.

## Rules for both groups

These rules are for coding agents and for people (D-04). `README.md` links to this section and to the two recipes that it names.

#### Event store instances

CAUTION: Before the first deploy to production, select the event store instances (D-55). durable-events does not move stored events. After a change, the stored aggregates look empty.

- All aggregates use the default event store instance `'global'` (D-55).
- The kit sets no `jurisdiction` and no `locationHint` (D-55).
- Before the first deploy to production, select the instance of each aggregate, the `jurisdiction`, and the `locationHint`.
- After the first deploy to production, do not change the instances, the `jurisdiction`, or the `store` of `setupDurableEvents()`.

#### Personal data

CAUTION: Before the project stores the first event with personal data, select its method for personal data (D-73). durable-events cannot change or erase a stored event. ([README][de-personal], [GitHub][de-personal-gh])

- The durable-events README describes two possible methods: a table outside the events, or one key for each person. It recommends neither method.
- The events of the example contain an email address. Thus this rule also applies to a project that keeps the example (D-73).
- The project has no method now. The event `UserRegistered` contains the email address, and the project cannot erase it from the event store. The method is an open point of the owner (T-08).
- Until the owner selects a method, do not put more personal data in an event. If a task needs personal data in an event, ask the person (T-08).

#### Rollbacks

CAUTION: Do not roll back past a deploy that stored new events (D-91). The old code cannot load these events. ([README][de-deploy], [GitHub][de-deploy-gh])

- A new event is an event of a new class, with a new class name, or with a new version of its class.
- If the project is in production and a change stores new events, tell the person this rule. See [Change an event](docs/recipes/change-an-event.md).

#### Recipes for both groups

- To change the fields or the name of an event class, use an upcaster and `formerNames`. See [Change an event](docs/recipes/change-an-event.md) (D-73).
- To stop lost updates, use the `ETag` and `If-Match` headers. See [Guard against lost updates](docs/recipes/guard-against-lost-updates.md) (D-73).

## Forbidden

Never do these actions:

- Never import from `zod/*`, for example `zod/mini` (D-32, D-84).
- Never import a file with `../` (D-127).
- Never import a file with the form `./folder/file.js`. Use the import alias (D-127).
- Never install or use `@cloudflare/vitest-pool-workers` (D-16, D-84).
- Never write a subclass of `EventStore` (D-54).
- Never call `command()` or `query()` in a handler or in a Durable Object class (D-25).
- Never change the code of the layer rules in `eslint.config.js` without the approval of the person. This code is `LAYERS`, each constant that a row uses, and each function and each block that makes the layer rules. A new error code in `BASE_SYNTAX` is the exception (D-41, D-129).
- Never put an inline configuration comment in `src/`, for example `/* eslint-disable */` (D-129).
- Never delete a disable comment in `test/lint-fixtures/` to make ESLint pass. The exception is a line that an approved change of the code of the layer rules permits (D-129).
- Never change `linterOptions` in `eslint.config.js`. The self-test files and the rule for the inline configuration comments use these options (D-129).
- Never add an ignore entry for `test/lint-fixtures/`, for example in `globalIgnores()` (D-129).
- Never dispatch a background command in a consumer (D-59, D-71).
- Never change, move, or remove a deployed migration (D-64).
- Never sort the object keys in the object literal of the migrations (D-83).
- Never minify the build. Never remove `keepNames` from `vite.config.js` (D-76).
- Never keep request data in a module-level variable (D-26).
- Never give a value of an end user to `raw()` (D-128).
- Never put a helper file in `src/commands/` or in `src/queries/` (D-121).
- Never use `vi.resetModules()` in a test (D-89).
- Never edit `worker-configuration.d.ts` by hand (D-81).

## Library digest

This digest gives the library rules that apply to the kit (D-113). Each rule links to the README in `node_modules/` and to the docs on GitHub at the pinned commit (D-10).

The packages do not ship their `docs/` folders. For a rule from a `docs/` file, the README link goes to the nearest section of the README.

### Zeg

Zeg dispatches each write as a command and each read as a query (D-20). The kit pins commit `f9a61454e9d61e33f7edf32a3961ef0e92c178af` (D-10).

#### Files and pairs

- Make sure that each file that a glob finds is part of a pair. Else `Zeg()` throws `INVALID_CONFIG`, and the Worker does not start (D-121). ([README][zeg-rules], [GitHub][zeg-rules-gh])
- Give a handler file the name of its message file, plus `Handler`. The names are case-sensitive. ([README][zeg-rules], [GitHub][zeg-rules-gh])
- Put a message file and its handler file in the same folder and in the same glob output. ([README][zeg-rules], [GitHub][zeg-rules-gh])
- Make the default export of each file a class. Zeg reads only the default export. ([README][zeg-opinions], [GitHub][zeg-opinions-gh])

#### Handlers

- Do not give a handler class constructor parameters. Zeg makes a new handler instance for each dispatch, with no arguments. ([README][zeg-rules], [GitHub][zeg-rules-gh])
- Zeg gives no context to a handler. A handler imports only `env` from `'cloudflare:workers'` (D-26, D-129). For work after the response, use a background command (D-71). ([README][zeg-rules], [GitHub][zeg-rules-gh])
- Do not call `command()` or `query()` in a handler. Zeg permits it, but the kit forbids it (D-25). ([README][zeg-rules], [GitHub][zeg-rules-gh])
- Do not return `undefined` from a query handler. Else `query()` rejects with `UNDEFINED_RESULT`. A query handler can return `null`. ([README][zeg-rules], [GitHub][zeg-rules-gh])
- Return nothing from a command handler. `command()` resolves to `undefined` (D-29). ([README][zeg-opinions], [GitHub][zeg-opinions-gh])

#### Messages

- Make each message with `new` and its class. Zeg rejects a plain object, an array, and a primitive (D-33). ([README][zeg-rules], [GitHub][zeg-rules-gh])
- Zeg does not freeze, copy, or change the message. ([README][zeg-rules], [GitHub][zeg-rules-gh])
- Give a subclass of a message class its own pair. A subclass is a different class. ([README][zeg-rules], [GitHub][zeg-rules-gh])

#### Zeg() and middleware

- Each `Zeg()` call replaces all pairs and all middleware functions (D-89). ([README][zeg-api], [GitHub][zeg-api-gh])
- `Zeg()` runs when the Worker starts. An `INVALID_CONFIG` error stops the Worker, and `vite dev` does not start. ([README][zeg-errors], [GitHub][zeg-errors-gh])
- The first middleware function in the array is the outermost. ([README][zeg-middleware], [GitHub][zeg-middleware-gh])
- In a middleware function, call `next()` one time only. A second call rejects with `NEXT_CALLED_TWICE`. ([README][zeg-middleware], [GitHub][zeg-middleware-gh])
- Put the middleware files outside the glob folders (D-70). ([README][zeg-middleware], [GitHub][zeg-middleware-gh])
- A command with `static background = true` runs in the background, and the caller does not wait (D-71). ([README][zeg-middleware], [GitHub][zeg-background-gh])

#### Types, errors, and tests

- In JavaScript, the result type of `query()` is `unknown`. Give the result a JSDoc `@type` cast. ([README][zeg-types], [GitHub][zeg-types-gh])
- `ZegError` has the properties `name`, `code`, and `message`. `toProblem()` and `toErrorPage()` give it status 500 (D-43). ([README][zeg-errors], [GitHub][zeg-errors-gh])
- To replace a handler in a test, call `Zeg()` with a hand-written glob output (D-89). `test/consumers/reactors/WelcomeEmailReactor.test.js` is the example. ([README][zeg-why], [GitHub][zeg-fake-handler-gh])

### durable-events

durable-events keeps the events of the aggregates, and delivers new events to the consumers (D-20). The kit pins commit `f894881c2b5385a63cd171fca4cbe9d57f0a82a0` (D-10).

#### Events

- Use only JSON values in a payload: strings, finite numbers, booleans, `null`, arrays, and plain objects. For a date, use an ISO 8601 string. ([README][de-events], [GitHub][de-events-gh])
- Do not use private fields, symbol keys, or properties that are not enumerable in an event. ([README][de-events], [GitHub][de-events-gh])
- Record an event object only one time. Make a new event object with `new` for each `recordThat()`. ([README][de-events], [GitHub][de-events-gh])
- The library does not run the constructor for a stored event (D-51). ([README][de-events], [GitHub][de-events-gh])
- The payload and the metadata of one event must be 1,900,000 bytes or less together. Else `recordThat()` throws `PAYLOAD_TOO_LARGE` (D-43). ([README][de-limits], [GitHub][de-limits-gh])

#### Change an event

- Add a new upcaster only at the end of `static upcasters`. Do not remove or reorder an upcaster. ([README][de-change], [GitHub][de-change-gh])
- Make an upcaster synchronous. Make it return a plain object with JSON values. Put `...payload` last. ([README][de-change], [GitHub][de-change-gh])
- If you rename an event class, add the old name to `static formerNames`. An aggregate class also accepts `static formerNames`. ([README][de-change], [GitHub][de-change-gh])
- For a value of the old events, use an upcaster. A default value in the constructor does not apply to old events. ([README][de-change], [GitHub][de-change-gh])
- If the project is in production, make one change with only the new event class. Tell the person to deploy this change before the change that records the event (D-91). Old code throws `UNKNOWN_EVENT` for an event that it cannot read. ([README][de-deploy], [GitHub][de-deploy-gh])
- Old code cannot read an event of a new class, with a new class name, or with a new version of its class. Do not roll back past a deploy that stored such an event. ([README][de-deploy], [GitHub][de-deploy-gh])

#### Aggregates

- Make an aggregate with `load()` or `start()`, not with `new`. The constructor of an aggregate must not need arguments. ([README][de-aggregates], [GitHub][de-aggregates-gh])
- `load()` of an unknown ULID returns an empty aggregate with version 0. ([README][de-aggregates], [GitHub][de-aggregates-gh])
- If `applyEvents()` throws an error in `recordThat()`, load the aggregate again. The state of the aggregate is not correct. ([README][de-aggregates], [GitHub][de-aggregates-gh])
- Before you call `save()` again on the same aggregate, wait for the first `save()`. ([README][de-aggregates], [GitHub][de-aggregates-gh])
- Keep each aggregate small. The library has no snapshots, and `load()` applies all events. ([README][de-limits], [GitHub][de-limits-gh])

#### Consumers and delivery

- Do not keep the state of a request in a consumer. `setupDurableEvents()` makes one instance of each consumer. ([README][de-consumers], [GitHub][de-consumers-gh])
- Make each consumer safe to run again for the same event. The library delivers each event at least one time. ([README][de-delivery], [GitHub][de-delivery-gh])
- Do not make a consumer depend on the order of the calls. A consumer can get an older event after a newer event. ([README][de-consumers], [GitHub][de-consumers-gh])
- The library sorts the paths of the consumers by character code. The README puts numbers in the file names for the order. The kit uses the folders `projections/` and `reactors/` for the order, and no numbers (D-124). ([README][de-consumers], [GitHub][de-consumers-gh])
- In a consumer for an outside effect, do not read a read model that an earlier consumer writes. Use the payload of the event. ([README][de-consumers], [GitHub][de-consumers-gh])
- Give each consumer its own class name. Error messages name a consumer by its class name. ([README][de-consumers], [GitHub][de-consumers-gh])
- After a `ConsumerError` from `save()`, do not run the command again. The event store contains the events (D-44). ([README][de-errors], [GitHub][de-errors-gh])
- Make sure that each delivery round takes less than 60 seconds. A longer round can lose the order of the events. ([README][de-after-error], [GitHub][de-after-error-gh])

#### Retries and duplicates

- If a reactor makes a new aggregate, give the new aggregate the ULID of the event (D-59). ([README][de-reactor], [GitHub][de-reactor-gh])
- In the handler of the follow-up command, return after a `ConcurrencyError` (D-59). ([README][de-reactor], [GitHub][de-reactor-gh])
- In the reactor, catch a `ConsumerError` of the new aggregate (D-59). Write `error.toJSON()` to the log (D-72). ([README][de-reactor], [GitHub][de-reactor-gh])
- The kit has no protection against a repeated create request (D-36). The pattern of the README needs the ULID of the new aggregate from the end user. If a project needs this protection, ask the person (D-34, D-36). ([README][de-create], [GitHub][de-create-gh])
- To stop lost updates, use the `ETag` and `If-Match` headers (D-73). ([README][de-lost], [GitHub][de-lost-gh])

#### Secrets and personal data

- Never put secrets in an event, for example passwords, password hashes, or tokens. ([README][de-personal], [GitHub][de-personal-gh])
- The library cannot change or erase a stored event. This includes its payload and its metadata. Obey the rule of [Personal data](#personal-data) (D-73). ([README][de-personal], [GitHub][de-personal-gh])

#### Event store instances and errors

- Before the first deploy to production, select the event store instances, the `jurisdiction`, and the `locationHint` (D-55). ([README][de-instances], [GitHub][de-instances-gh])
- Call `setupDurableEvents()` one time, at the start of the module (D-126). ([README][de-instances], [GitHub][de-instances-gh])
- Use the `code` of an error, or `instanceof` for `ConcurrencyError` and `ConsumerError` (D-43). ([README][de-errors], [GitHub][de-errors-gh])
- The README uses `isUlid()` before `load()` for a ULID from a request. The kit does not call `isUlid()` before `load()`. `load()` throws `INVALID_ULID`, and the response gets status 404 (D-35, D-43). The part [Routes](#routes) of the checklist gives the one exception. ([README][de-errors], [GitHub][de-errors-gh])
- If the Worker does not start because the build tool changed the class names, set `keepNames` (D-76). ([README][de-errors], [GitHub][de-errors-gh])
- `redeliver()` throws a `USAGE` error if `setupDurableEvents()` got no consumers (D-79). ([README][de-redeliver], [GitHub][de-redeliver-gh])
- `replay()` does not run a consumer with `static replay = false`. ([README][de-replay], [GitHub][de-replay-gh])
- If a read model is empty and live deliveries continue, `replay()` can lose an event that changes only a part of a row. ([README][de-replay-live], [GitHub][de-replay-live-gh])

#### Tests

- In an aggregate test, use `fromHistory()`. An aggregate from `fromHistory()` cannot save (D-86). ([README][de-test-aggregates], [GitHub][de-test-aggregates-gh])
- In a consumer test, use `testEvent()`. Use `testEvent()` only in tests (D-86). ([README][de-test-consumers], [GitHub][de-test-consumers-gh])

### durable-migrations

durable-migrations runs the migrations of each read-model class (D-20). The kit pins commit `46b6820d127bb3f5f4c358eb9e130e0861d29b81` (D-10).

#### Rules

These are all rules of the section Rules of the README (D-64):

1. Add a new migration only at the end of the list. After a person deploys a migration, do not change, move, or remove it. To correct an error, add a new migration. ([README][dm-rules], [GitHub][dm-rules-gh])
2. Give each migration a name that no other migration has. For two keys with the same name, JavaScript keeps only the last value. ([README][dm-rules], [GitHub][dm-rules-gh])
3. Do not use a name that contains only digits, for example `42`. Do not use the name `__proto__`. ([README][dm-rules], [GitHub][dm-rules-gh])
4. Keep all migrations in one object literal. Do not use `import * as`, spread syntax (`...`), or `Object.assign()`. Do not sort the keys. The README also says: import the list by its name. The kit has no import of the list. The kit gives the object literal to `runMigrations()`, in the constructor (D-64). ([README][dm-rules], [GitHub][dm-rules-gh])
5. Do not put a comment or an extra semicolon after the last statement of a migration. ([README][dm-rules], [GitHub][dm-rules-gh])
6. Do not use `BEGIN`, `COMMIT`, `ROLLBACK`, or `SAVEPOINT`. The runner controls the transaction. ([README][dm-rules], [GitHub][dm-rules-gh])
7. Make sure that all new migrations complete in less than 30 seconds. This is the time limit of `blockConcurrencyWhile()` and the default CPU time limit. If you set a lower `limits.cpu_ms`, use that value. Local tests do not stop a slow migration. ([README][dm-rules], [GitHub][dm-rules-gh])
8. Do not catch the error of the runner in the callback of `blockConcurrencyWhile()`. If you catch it, throw it again (D-63). ([README][dm-rules], [GitHub][dm-rules-gh])
9. Make each migration compatible with the old code that you can roll back to. ([README][dm-rules], [GitHub][dm-compatible-gh])
10. Before a person deploys the new migrations, do a test of them on an instance that has the old schema. See [Add a migration](docs/recipes/add-a-migration.md). The linked page of the library shows a test that imports the list. The test of the recipe uses the constant `deployedMigrations` of the test file (D-64). ([README][dm-rules], [GitHub][dm-old-schema-gh])

#### Schema compatible with old code

- These changes are safe in one deploy ([README][dm-rules], [GitHub][dm-compatible-gh]):
  - a new table
  - an index that is not `UNIQUE`
  - a new column that accepts `NULL` or has a `DEFAULT`.
- A new column is safe only if the old `INSERT` statements give the names of their columns. ([README][dm-rules], [GitHub][dm-compatible-gh])
- If the project is in production, make two changes for each of these schema changes ([README][dm-rules], [GitHub][dm-compatible-gh]):
  - a rename or a drop of a column or a table that the old code uses
  - a `UNIQUE` index on a column that the old code writes
  - a new constraint that the writes of the old code break, for example `NOT NULL` without `DEFAULT`.
- In the first of the two changes, change the code so that it also operates with the new schema. Tell the person to deploy the first change before the second change (D-91). ([README][dm-rules], [GitHub][dm-compatible-gh])
- If a deployed migration is not compatible with the old code, make a correction. Tell the person to deploy the correction, not to roll back (D-91). ([README][dm-rules], [GitHub][dm-compatible-gh])
- Do not change the table `_migrations`. Do not change the schema by hand. ([README][dm-rules], [GitHub][dm-all-rules-gh])

#### RPC methods during a deploy

During a deploy, the old code and the new code run at the same time. These rules apply to the RPC methods of a read-model class:

- Do not change the arguments of a method that exists. You can add an optional argument at the end. ([README][dm-guides], [GitHub][dm-methods-gh])
- Do not remove a property from a return value. Do not change the type of a property of a return value. You can add a property. ([README][dm-guides], [GitHub][dm-methods-gh])
- To replace a method, add a new method with a new name. If the project is in production, remove the old method in a second change. Tell the person to deploy the first change before the second change (D-91). ([README][dm-guides], [GitHub][dm-methods-gh])
- If the project is in production, make one change with only the new method. Tell the person to deploy this change before the change that calls the method (D-91). ([README][dm-guides], [GitHub][dm-methods-gh])
- If the project is in production, make one change with only a new property of a return value. Tell the person to deploy this change before the change that reads the property (D-91). ([README][dm-guides], [GitHub][dm-methods-gh])

#### Runner

- Each instance runs its new migrations at its next start, before its first request. All new migrations run in one transaction. ([README][dm-how], [GitHub][dm-how-gh])
- If a migration fails, the start of the instance fails. The stub keeps the error. Thus get a new stub for each call (D-62). ([README][dm-how], [GitHub][dm-how-gh])
- In a test on a new instance, compare the names in `_migrations` with the constant `migrationNames` (D-64, D-86). The linked page of the library shows a test that imports the list. The kit has no import of the list. ([README][dm-rules], [GitHub][dm-vitest-gh])
- If a migration changes many rows, measure its time on an instance with as many rows as the largest instance. ([README][dm-rules], [GitHub][dm-time-gh])

[zeg-rules]: node_modules/@otar/zeg/README.md#rules
[zeg-rules-gh]: https://github.com/otar/zeg/blob/f9a61454e9d61e33f7edf32a3961ef0e92c178af/README.md#rules
[zeg-opinions]: node_modules/@otar/zeg/README.md#opinions
[zeg-opinions-gh]: https://github.com/otar/zeg/blob/f9a61454e9d61e33f7edf32a3961ef0e92c178af/README.md#opinions
[zeg-api]: node_modules/@otar/zeg/README.md#api
[zeg-api-gh]: https://github.com/otar/zeg/blob/f9a61454e9d61e33f7edf32a3961ef0e92c178af/README.md#api
[zeg-errors]: node_modules/@otar/zeg/README.md#errors
[zeg-errors-gh]: https://github.com/otar/zeg/blob/f9a61454e9d61e33f7edf32a3961ef0e92c178af/README.md#errors
[zeg-middleware]: node_modules/@otar/zeg/README.md#middleware
[zeg-middleware-gh]: https://github.com/otar/zeg/blob/f9a61454e9d61e33f7edf32a3961ef0e92c178af/README.md#middleware
[zeg-background-gh]: https://github.com/otar/zeg/blob/f9a61454e9d61e33f7edf32a3961ef0e92c178af/docs/syntax.md#313-background-commands
[zeg-types]: node_modules/@otar/zeg/README.md#types-in-the-editor
[zeg-types-gh]: https://github.com/otar/zeg/blob/f9a61454e9d61e33f7edf32a3961ef0e92c178af/README.md#types-in-the-editor
[zeg-why]: node_modules/@otar/zeg/README.md#why-zeg
[zeg-fake-handler-gh]: https://github.com/otar/zeg/blob/f9a61454e9d61e33f7edf32a3961ef0e92c178af/docs/syntax.md#73-test-with-a-fake-handler
[de-events]: node_modules/durable-events/README.md#events
[de-events-gh]: https://github.com/otar/durable-events/blob/f894881c2b5385a63cd171fca4cbe9d57f0a82a0/README.md#events
[de-change]: node_modules/durable-events/README.md#change-an-event
[de-change-gh]: https://github.com/otar/durable-events/blob/f894881c2b5385a63cd171fca4cbe9d57f0a82a0/README.md#change-an-event
[de-deploy]: node_modules/durable-events/README.md#run-and-deploy
[de-deploy-gh]: https://github.com/otar/durable-events/blob/f894881c2b5385a63cd171fca4cbe9d57f0a82a0/README.md#run-and-deploy
[de-aggregates]: node_modules/durable-events/README.md#aggregates
[de-aggregates-gh]: https://github.com/otar/durable-events/blob/f894881c2b5385a63cd171fca4cbe9d57f0a82a0/README.md#aggregates
[de-limits]: node_modules/durable-events/README.md#limits
[de-limits-gh]: https://github.com/otar/durable-events/blob/f894881c2b5385a63cd171fca4cbe9d57f0a82a0/README.md#limits
[de-consumers]: node_modules/durable-events/README.md#consumers
[de-consumers-gh]: https://github.com/otar/durable-events/blob/f894881c2b5385a63cd171fca4cbe9d57f0a82a0/README.md#consumers
[de-delivery]: node_modules/durable-events/README.md#delivery
[de-delivery-gh]: https://github.com/otar/durable-events/blob/f894881c2b5385a63cd171fca4cbe9d57f0a82a0/README.md#delivery
[de-after-error]: node_modules/durable-events/README.md#after-a-consumer-error
[de-after-error-gh]: https://github.com/otar/durable-events/blob/f894881c2b5385a63cd171fca4cbe9d57f0a82a0/README.md#after-a-consumer-error
[de-redeliver]: node_modules/durable-events/README.md#redeliver
[de-redeliver-gh]: https://github.com/otar/durable-events/blob/f894881c2b5385a63cd171fca4cbe9d57f0a82a0/README.md#redeliver
[de-reactor]: node_modules/durable-events/README.md#a-reactor-that-makes-a-new-aggregate
[de-reactor-gh]: https://github.com/otar/durable-events/blob/f894881c2b5385a63cd171fca4cbe9d57f0a82a0/README.md#a-reactor-that-makes-a-new-aggregate
[de-create]: node_modules/durable-events/README.md#a-create-request-that-comes-again
[de-create-gh]: https://github.com/otar/durable-events/blob/f894881c2b5385a63cd171fca4cbe9d57f0a82a0/README.md#a-create-request-that-comes-again
[de-lost]: node_modules/durable-events/README.md#lost-updates
[de-lost-gh]: https://github.com/otar/durable-events/blob/f894881c2b5385a63cd171fca4cbe9d57f0a82a0/README.md#lost-updates
[de-personal]: node_modules/durable-events/README.md#secrets-and-personal-data
[de-personal-gh]: https://github.com/otar/durable-events/blob/f894881c2b5385a63cd171fca4cbe9d57f0a82a0/README.md#secrets-and-personal-data
[de-instances]: node_modules/durable-events/README.md#event-store-instances
[de-instances-gh]: https://github.com/otar/durable-events/blob/f894881c2b5385a63cd171fca4cbe9d57f0a82a0/README.md#event-store-instances
[de-errors]: node_modules/durable-events/README.md#errors
[de-errors-gh]: https://github.com/otar/durable-events/blob/f894881c2b5385a63cd171fca4cbe9d57f0a82a0/README.md#errors
[de-replay]: node_modules/durable-events/README.md#replay
[de-replay-gh]: https://github.com/otar/durable-events/blob/f894881c2b5385a63cd171fca4cbe9d57f0a82a0/README.md#replay
[de-replay-live]: node_modules/durable-events/README.md#replay-and-live-deliveries
[de-replay-live-gh]: https://github.com/otar/durable-events/blob/f894881c2b5385a63cd171fca4cbe9d57f0a82a0/README.md#replay-and-live-deliveries
[de-test-aggregates]: node_modules/durable-events/README.md#testing-your-aggregates
[de-test-aggregates-gh]: https://github.com/otar/durable-events/blob/f894881c2b5385a63cd171fca4cbe9d57f0a82a0/README.md#testing-your-aggregates
[de-test-consumers]: node_modules/durable-events/README.md#testing-your-consumers
[de-test-consumers-gh]: https://github.com/otar/durable-events/blob/f894881c2b5385a63cd171fca4cbe9d57f0a82a0/README.md#testing-your-consumers
[dm-rules]: node_modules/durable-migrations/README.md#rules
[dm-rules-gh]: https://github.com/otar/durable-migrations/blob/46b6820d127bb3f5f4c358eb9e130e0861d29b81/README.md#rules
[dm-compatible-gh]: https://github.com/otar/durable-migrations/blob/46b6820d127bb3f5f4c358eb9e130e0861d29b81/docs/writing-migrations.md#keep-the-schema-compatible-with-old-code
[dm-all-rules-gh]: https://github.com/otar/durable-migrations/blob/46b6820d127bb3f5f4c358eb9e130e0861d29b81/docs/writing-migrations.md#rules
[dm-old-schema-gh]: https://github.com/otar/durable-migrations/blob/46b6820d127bb3f5f4c358eb9e130e0861d29b81/docs/test-and-deploy.md#do-a-test-with-vitest-on-an-object-with-the-old-schema
[dm-vitest-gh]: https://github.com/otar/durable-migrations/blob/46b6820d127bb3f5f4c358eb9e130e0861d29b81/docs/test-and-deploy.md#do-a-test-with-vitest
[dm-time-gh]: https://github.com/otar/durable-migrations/blob/46b6820d127bb3f5f4c358eb9e130e0861d29b81/docs/test-and-deploy.md#measure-the-time-of-the-migrations
[dm-methods-gh]: https://github.com/otar/durable-migrations/blob/46b6820d127bb3f5f4c358eb9e130e0861d29b81/docs/test-and-deploy.md#keep-the-methods-compatible-during-a-deployment
[dm-guides]: node_modules/durable-migrations/README.md#guides
[dm-how]: node_modules/durable-migrations/README.md#how-it-works
[dm-how-gh]: https://github.com/otar/durable-migrations/blob/46b6820d127bb3f5f4c358eb9e130e0861d29b81/docs/how-it-works.md
