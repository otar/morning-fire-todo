# morning-fire-todo

morning-fire-todo is a simple todo app on one Cloudflare Worker. People use HTML pages with forms. The pages have no script. Programs use a JSON API under `/api` with an API token. The app starts from the morning-fire starter kit (D-01, D-06).

The app has these features (T-01 to T-05):

- Sign up, log in, and log out with an email address and a password.
- Add a todo, list the todos, change the title of a todo, mark a todo as done or as not done, and delete a todo. Each of these features is on the web pages and on the API.
- One API token for each person. The account page creates a new API token, and it revokes the API token.
- One layout for all pages, with a light color scheme only.

The app uses these libraries and tools (D-02):

- Vite with `@cloudflare/vite-plugin`: the dev server and the build.
- itty-router: the API routes under `/api`, and the web routes outside `/api`.
- zod: the validation of the input.
- Zeg: commands and queries (CQRS).
- durable-events: aggregates, events, and consumers, with a Durable Object as the event store.
- durable-migrations: the SQL migrations of each read-model class.

All source files and test files are JavaScript files. TypeScript only does a type check of the JavaScript (D-03, D-80).

This file is for people (D-110). `AGENTS.md` and the recipe files in `docs/recipes/` are for coding agents (D-111). `CLAUDE.md` imports `AGENTS.md` for Claude Code (D-115). `docs/decisions.md` gives the decisions of the kit and of the project (D-116). An ID in parentheses, for example (T-02), refers to a decision in that file.

## Quick start

You need Node.js `^24.14.0 || >=26.0.0` and npm (D-14). The file `.nvmrc` contains `24`.

1. Clone the repository of the project (D-06):

   ```sh
   git clone https://github.com/otar/morning-fire-todo.git
   cd morning-fire-todo
   ```

2. Install the dependencies:

   ```sh
   npm install
   ```

3. Start the dev server on `http://localhost:5173`:

   ```sh
   npm run dev
   ```

4. In a browser, open `http://localhost:5173/`. Without a session, the app shows the page to log in (T-03).

5. Click "Sign up". Give an email address and a password of 8 characters or more. Then log in with the same values. The app shows the page of your todos.

6. Add a todo. Then use the buttons "Done", "Reopen", and "Delete", and the link "Edit".

7. To use the API, open the account page: click your email address in the header. Click "Create API token", and copy the token. The page shows the token only one time (T-02).

8. In a second terminal, add a todo with the API. Replace `<token>` with your API token:

   ```sh
   curl -i -X POST http://localhost:5173/api/todos \
     -H 'authorization: Bearer <token>' \
     -H 'content-type: application/json' \
     -d '{"title":"Buy milk"}'
   ```

   The response gets status 201 and a body with the ULID of the new todo, for example `{"ulid":"01KBY8Z3J5R7T9VWXYZ0123456"}`.

9. List your todos:

   ```sh
   curl -i http://localhost:5173/api/todos -H 'authorization: Bearer <token>'
   ```

   The response gets status 200 and a body with your todos, for example `{"todos":[{"ulid":"01KBY8Z3J5R7T9VWXYZ0123456","title":"Buy milk","done":false}],"next":null}`. The section [API](#api) gives all routes.

The session cookie has the attribute `Secure` (T-02). Chrome keeps such a cookie on `http://localhost`. If your browser does not keep it, the app shows the page to log in again after each log-in. Then use Chrome for the dev server.

The dev server keeps its data in `.wrangler/` between two starts. Thus your account and your todos stay after a restart.

## Scripts

Run each script with `npm run <name>`.

| Script | Shell command | Description |
| --- | --- | --- |
| `dev` | `vite dev` | Starts the dev server on `http://localhost:5173`. |
| `build` | `vite build` | Writes the Worker and the static assets to `dist/`. |
| `preview` | `vite preview` | Runs the build output in workerd. |
| `deploy` | `vite build && wrangler deploy` | Builds the Worker and deploys it. This is the manual deploy (D-91). |
| `test` | `vitest run` | Runs all tests in workerd (D-85). |
| `test:watch` | `vitest` | Runs all tests in workerd, and runs them again after each change of a file (D-82). |
| `coverage` | `vitest run --coverage` | Writes the coverage report to `coverage/` (D-87). |
| `lint` | `eslint --max-warnings 0 .` | Runs ESLint. One warning makes the script fail (D-84). |
| `format` | `prettier --write .` | Changes the layout of all files with Prettier. |
| `format:check` | `prettier --check .` | Does the format check (D-82, D-119). |
| `typecheck` | `tsc --noEmit -p jsconfig.json` | Does the type check (D-80). |
| `types` | `wrangler types` | Writes `worker-configuration.d.ts` again (D-81). |
| `types:check` | `wrangler types --check` | Makes sure that `worker-configuration.d.ts` agrees with `wrangler.jsonc` (D-81). |
| `fix` | `wrangler types`, `eslint --fix --fix-type problem,suggestion,layout .`, and `prettier --write .`, in this order | Writes `worker-configuration.d.ts` again, corrects the ESLint problems that ESLint can correct, and formats all files. It does not delete an unused disable comment (D-82, D-129). If ESLint finds an error that it cannot correct, the script stops before Prettier. Run it before the check script (D-82). |
| `check` | `npm run` for `lint`, `format:check`, `types:check`, `typecheck`, `test`, and `build`, in this order | Runs all checks. This is the check script. The work is done only when this script passes (D-82). |

Without the field `secrets` in `wrangler.jsonc`, `wrangler types` also reads a local `.dev.vars` or `.env` file. If `npm run fix` changes `worker-configuration.d.ts`, but `wrangler.jsonc` and the version of `wrangler` did not change, such a file is usually the cause. Then obey the section [Secrets](#secrets) (D-81, D-93).

The CI workflow `.github/workflows/check.yml` runs `npm ci` and the check script on each push to `main` and on each pull request (D-90). Each push to `main` gets its own run. A new run for the same pull request stops the older run. On a branch other than `main`, only the pull request of the branch starts a run. If the main branch of your project has a different name, change the name in `check.yml`.

## Architecture

Each library has one job (D-20):

| Library | Job |
| --- | --- |
| itty-router | Finds the route for a request: an API route under `/api`, or a web route. |
| zod | Validates the input of a controller. |
| Zeg | Dispatches each write as a command and each read as a query. |
| durable-events | Keeps the events of the aggregates, and delivers new events to the consumers. |
| durable-migrations | Runs the migrations of each read-model class. |

The files in `src/http/` are the routers, the routes, and the controllers (D-40, D-47, D-48):

- `src/http/router.js` makes the routers, but it contains no route. The main router sends each request under `/api` to the API router, and each other request to the web router.
- A file in `public/` comes before the Worker. Thus the web router gets only the paths outside `/api` that match no file in `public/` (D-78).
- A route is an HTTP method and a path, and the controller that itty-router calls for them. `src/http/routes/api.js` contains the list of the API routes. `src/http/routes/web.js` contains the list of the web routes.
- Each route has a name, for example `users.show`. The lists of the routes give each route its name and its path with `named()` of `src/lib/routes.js`. `route()` returns the URL of a route, and `redirect()` returns a redirect to a route (D-141).
- A controller validates the input, makes a message, and calls `command()` or `query()`, not both (D-21, D-135). The API controllers are in `src/http/controllers/api/`, and the web controllers are in `src/http/controllers/web/`.
- The name of a controller is the name of its message in lower camel case, and `Controller`, for example `registerUserController` (D-47, D-50).
- An API controller returns JSON. A web controller gives the data of the page to a page view of `src/views/pages/`, and returns the page with `htmlPage()` of `src/lib/html.js` (D-48, D-140). After a change, a web controller returns `redirect()` with the name of the next route. The response gets status 303 (D-136, D-141). A view makes the page with the tag `html`. The tag escapes each value in the page. Some places in a page are not safe with the tag. `docs/decisions.md` gives the rules for the tag (D-128).
- `htmlPage()` sets two headers on each HTML page and each error page: `content-security-policy` and `x-content-type-options` (D-128).
- A controller catches no error. The function in the option `catch` of the API router and of the web router changes each error into a response (D-40). An error of an API route gets a problem response. An error of a web route gets an error page. Both get the status of the table in [Status of each error](#status-of-each-error) (D-42, D-43).
- A `ConsumerError` is the exception. For this error, the function in the option `catch` of the router returns a response with status 202 (D-44). This response is not a problem response and not an error page.
- The authentication guard `src/http/guards/authentication.js` runs before each route. See [Authentication](#authentication).

The HTML of the pages is in `src/views/` (D-140):

- `src/views/layouts/app.js` contains `appLayout()`, the layout of each page and of each error page. It makes the full HTML document (T-04).
- `src/views/pages/` contains one page view for each page, for example `todosPage()` in `todos.js`. The router makes each error page with `errorPage()`.
- `src/views/partials/` contains the parts of the pages: `todoItem()`, `pagination()`, and `fieldErrors()`.
- A view gets all data in its arguments. It imports only `src/lib/html.js`, `src/lib/routes.js`, and other views. A controller and the router import only a page view (D-129, D-141).

The flow of a write and a read of a todo (D-27):

```text
POST /api/todos
  -> itty-router: router.js -> API router -> authenticationGuard -> addTodoController
  -> zod validates the body
  -> ulid() makes the ULID of the new todo (D-34)
  -> command(new AddTodo({ todoUlid, userUlid, title }))
  -> Zeg middleware: logDispatch, background, traceDispatch
  -> AddTodoHandler: TodoAggregateRoot.start(todoUlid).add(userUlid, title).save()
       -> EventStore (Durable Object of durable-events) stores TodoAdded
       -> the consumers run in the same request:
            projections/TodosProjection   -> TodosReadModel (Durable Object with durable-migrations)
  -> 201 { "ulid": "..." }

GET /api/todos/:ulid
  -> itty-router: router.js -> API router -> authenticationGuard -> getTodoController
  -> query(new GetTodo({ todoUlid, userUlid })) -> GetTodoHandler -> TodosReadModel.getTodo()
  -> 200 { "ulid": "...", "title": "...", "done": false }
```

Each method that a command handler calls returns the aggregate. Thus the handler calls the method and `save()` in one chain, for example `await user.changeEmail(email).save();` (D-138). The query handlers and the projections get a new stub of a read model with `readModel()` of `src/lib/durableObjects.js` (D-139).

By default, a read model has one instance, `'global'` (D-62). A read model or a store can also have one instance for each key, for example one instance for each owner. The table `NAMES` of `src/lib/durableObjects.js` contains the entries for these read models and stores. Before you add or change an entry, read the rules in [AGENTS.md, Keys of read models and stores](AGENTS.md#keys-of-read-models-and-stores) (D-137, D-139).

Usually, the consumers run after `save()`, in the same request. If a consumer fails, the event store keeps the events, and the response gets status 202 (D-44). Then the next `save()` of the aggregate or the cron trigger delivers the events again. Thus, after a response with a 2xx status, a read model can still contain the old data (D-24).

Each method of an aggregate returns the aggregate. Thus a command handler calls the method and `save()` in one chain, for example `await todo.complete(userUlid).save();` (D-138). The handlers, the projections, and the authentication guard get a new stub of a read model or of the store for each call. They use `readModel()` or `store()` of `src/lib/durableObjects.js`. Without a key, the stub is of the instance `'global'` (D-62, D-139). The project gives no key (T-07). A read model can have one instance for each key only if each event of its projection and each query message contain the key. `docs/decisions.md` gives the details (D-139).

The projections are in `src/consumers/projections/`, and the reactors are in `src/consumers/reactors/`. durable-events sorts the paths of the consumers by character code. Thus each projection runs before each reactor (D-124). In one folder, the consumers run in the order of their file names. A consumer does not depend on another consumer in the same folder. The file names have no numbers (D-50, D-124).

Each row of the table `LAYERS` in `eslint.config.js` is a layer: a kind of file in `src/`. A row gives the files of its layer, and the imports that these files can use. ESLint reports an error for each other import, and for a file of `src/` that is in no row (D-129). Some rules of the layers:

- A controller calls `command()` or `query()`, not both. A read model can contain old data. Thus the aggregate contains each rule that must always be true (D-135).
- The client does each check that only helps the end user, for example a check of a used email address. The client sends a read request before the write request (D-135).
- Only a query handler and a projection use a read-model binding. The table `NAMES` of `src/lib/durableObjects.js` is the exception (D-139). ESLint reads these bindings from `wrangler.jsonc` (D-129).
- Only durable-events uses the binding of the event store (D-54, D-129).
- A command handler can use each other binding, and it can call `fetch()` (D-129).
- An aggregate is synchronous, and it does no input and no output (D-134).
- The lists of the routes give each route its name and its path with `named()` of `src/lib/routes.js` (D-141).
- A view imports only `src/lib/html.js`, `src/lib/routes.js`, and other views. A controller and the router import only a page view. They do not import `html` or `raw` (D-140, D-141).
- Only `readModel()` and `store()` of `src/lib/durableObjects.js` call `getByName()` (D-62, D-139).
- ESLint ignores each inline configuration comment in `src/`, for example `/* eslint-disable */`. ESLint reports a warning for such a comment, and this warning makes the script `lint` fail (D-129).

The self-test files in `test/lint-fixtures/` contain lines that break these rules. Each such line has a disable comment. If a rule does not find its line, ESLint reports the disable comment as unused, and the script `lint` fails (D-129). Thus the self-test files find only a change that makes one of their lines correct.

The project added the row of the authentication guard, and it permits `src/lib/auth.js` in the command handlers (T-02). A coding agent asks you before it changes the code of the layer rules in `eslint.config.js`. This code is `LAYERS`, each constant that a row uses, and each function and each block that makes the layer rules. A new error code is the exception (D-41, D-129). If you approve a change of this code, the agent also deletes each self-test line that the change permits. To add a row, see the example in [Admin calls](#admin-calls).

The Worker has these Durable Object classes (D-61):

- `EventStore` of durable-events, with the binding `EVENT_STORE`.
- The read-model class `UsersReadModel`, with the binding `USERS_READ_MODEL`.
- The read-model class `TodosReadModel`, with the binding `TODOS_READ_MODEL` (T-05).
- The store `AuthStore`, with the binding `AUTH_STORE` (T-02).

A cron trigger calls `scheduled()` every 5 minutes. `scheduled()` calls `redeliver()` for the stopped deliveries. If `stats()` shows stopped deliveries, `scheduled()` writes a warning (D-79).

Each log line of the kit code is one JSON object. Workers Logs is on, and traces are off (D-77).

The docs of the libraries:

| Library | Local docs | Docs at the pinned commit (D-10) |
| --- | --- | --- |
| Zeg | `node_modules/@otar/zeg/README.md` | [README.md](https://github.com/otar/zeg/blob/f9a61454e9d61e33f7edf32a3961ef0e92c178af/README.md) |
| durable-events | `node_modules/durable-events/README.md` | [README.md](https://github.com/otar/durable-events/blob/f894881c2b5385a63cd171fca4cbe9d57f0a82a0/README.md) |
| durable-migrations | `node_modules/durable-migrations/README.md` | [README.md](https://github.com/otar/durable-migrations/blob/46b6820d127bb3f5f4c358eb9e130e0861d29b81/README.md) |

## Authentication

The web pages and the API use different credentials (T-02):

- On the web, a person logs in with an email address and a password. The response sets the session cookie. A session expires after 30 days. "Log out" ends the session.
- On the API, each request needs the header `Authorization: Bearer <token>`. The account page creates an API token. Each person has at most one API token. A new API token replaces the old API token. "Revoke API token" deletes it.
- The API does not read the session cookie, and the web pages do not read the header `Authorization`.

The authentication guard `src/http/guards/authentication.js` runs before each route of the API router and of the web router (D-135). It refuses each request by default. The public routes are `GET /signup`, `POST /signup`, `GET /login`, and `POST /login`.

- An API request without a valid API token gets a problem response with status 401, the code `UNAUTHENTICATED`, and the header `WWW-Authenticate: Bearer` (T-03).
- A web request without a valid session gets status 303 to `/login` (T-03).
- For each request with a method other than `GET` and `HEAD`, the guard first examines the header `Origin`. If this header gives another origin, the guard refuses the request. This rule also applies to the API and to the public routes (D-136). A request without this header passes, for example from curl. The cookie attribute `SameSite=Lax` also stops a form of another site in a usual browser (T-02).

The store `AuthStore` keeps the password hashes, the sessions, and the API tokens (T-02). These values are not in an event, because the event store cannot change or erase a value of an event. The event store also cannot make an email address unique across the aggregates, and a read model can have old data after a log-out (D-24). `docs/decisions.md` gives all reasons (T-02). A password hash is PBKDF2 with SHA-256, 100000 iterations, and a random salt. For each token, the store keeps only its SHA-256 hash. The table `accounts` makes each email address unique, without regard to the case of the letters. A second sign-up with the same email address gets status 409.

## Folder layout

The folders are by kind. `src/http/`, `src/consumers/`, and `src/views/` have one subfolder for each kind (D-120):

```text
public/               static assets
src/
  index.js            the Worker entry: Zeg(), setupDurableEvents(), exports, fetch(), scheduled()
  http/
    router.js         the routers, the problem responses, and the error-page responses
    guards/           authentication.js: the authentication guard
    routes/           api.js and web.js: the lists of the routes
    controllers/      api/ and web/: the controllers of each aggregate type
  commands/           Zeg pairs only: X.js and XHandler.js
  queries/            Zeg pairs only
  aggregates/         XAggregateRoot.js
  events/             one class in each file, class name = file name
  consumers/
    projections/      the consumers that write a read model
    reactors/         the consumers that dispatch a follow-up command
  read-models/        X.js for each read-model class
  stores/             AuthStore.js: the store of the authentication
  middleware/         Zeg middleware functions
  lib/                html.js: the HTML helpers
                      durableObjects.js: readModel() and store()
                      routes.js: the names of the routes, and the URL helpers
                      auth.js: the authentication helpers
  views/              layouts/, pages/, and partials/: the HTML of the pages
test/                 the same folders as src/, and session.js: the helper of the route tests
  lint-fixtures/      the self-test files of the ESLint rules (D-84, D-129)
docs/decisions.md     the decisions of the kit
docs/recipes/         the recipe files that AGENTS.md lists
```

The configuration files are at the top level: `package.json`, `wrangler.jsonc`, `vite.config.js`, `vitest.config.js`, `eslint.config.js`, `jsconfig.json`, and `.prettierrc.json`.

The field `imports` of `package.json` gives the import aliases, and it is their only configuration (D-127). An import alias is an import path that starts with `#/`. The prefix `#/` stands for the folder `src/`. For example, the import `#/lib/html.js` gets the file `src/lib/html.js`. The rules for the imports:

- An import of a file from another folder uses the import alias, in the source files and in the test files.
- A relative import with `./` is only for a file in the same folder.
- ESLint forbids an import that starts with `../`, and an import of the form `./folder/file.js` (D-84).
- The patterns of `import.meta.glob` stay relative (D-123).
- The field `imports` has two entries: `"#/*": "./src/*"` and `"#test/*": "./test/*"`. A new folder in `src/` needs no new entry. The route tests import the helper `test/session.js` with `#test/session.js` (T-06).
- Node.js accepts an import that starts with `#/` only from versions 24.14.0 and 25.4.0. Thus the range of `engines.node` starts at 24.14.0 (D-14).

## API

The API is under `/api`. The bodies of the requests and of the responses of the API are JSON. Each API route needs an API token (T-02). A web route has a path outside `/api`. It returns an HTML page, or a redirect after a change (D-40, D-136).

The API routes (T-05):

| Route | Input | Message | Success |
| --- | --- | --- | --- |
| `GET /api/todos` | query `limit`, `after` | `ListTodos` | 200 `{ todos, next }` |
| `POST /api/todos` | body `{ title }` | `AddTodo` | 201 `{ ulid }` |
| `GET /api/todos/:ulid` | path `ulid` | `GetTodo` | 200 `{ ulid, title, done }` |
| `PUT /api/todos/:ulid/title` | path `ulid`, body `{ title }` | `RenameTodo` | 204 |
| `POST /api/todos/:ulid/complete` | path `ulid` | `CompleteTodo` | 204 |
| `POST /api/todos/:ulid/reopen` | path `ulid` | `ReopenTodo` | 204 |
| `DELETE /api/todos/:ulid` | path `ulid` | `DeleteTodo` | 204 |

The web routes (T-01, T-02):

| Route | Input | Message | Success |
| --- | --- | --- | --- |
| `GET /` | none | none | 303 to `/todos` |
| `GET /signup` | none | none | 200, the form to sign up |
| `POST /signup` | form `email`, `password` | `RegisterUser` | 303 to `/login?registered=1` |
| `GET /login` | query `registered` | none | 200, the form to log in |
| `POST /login` | form `email`, `password` | `StartSession` | 303 to `/todos`, with the session cookie |
| `POST /logout` | none | `EndSession` | 303 to `/login`, and the response deletes the cookie |
| `GET /account` | none | `GetUser` | 200, the account page |
| `POST /account/api-token` | none | `CreateApiToken` | 200, a page with the new API token |
| `POST /account/api-token/revoke` | none | `RevokeApiToken` | 303 to `/account` |
| `GET /todos` | query `limit`, `after` | `ListTodos` | 200, the page of the todos |
| `POST /todos` | form `title` | `AddTodo` | 303 to `/todos` |
| `GET /todos/:ulid/edit` | path `ulid` | `GetTodo` | 200, the form to change the title |
| `POST /todos/:ulid/title` | path `ulid`, form `title` | `RenameTodo` | 303 to `/todos` |
| `POST /todos/:ulid/complete` | path `ulid` | `CompleteTodo` | 303 to `/todos` |
| `POST /todos/:ulid/reopen` | path `ulid` | `ReopenTodo` | 303 to `/todos` |
| `POST /todos/:ulid/delete` | path `ulid` | `DeleteTodo` | 303 to `/todos` |

- A person can read and change only the todos of that person. A todo of another person gets status 404, the same as an unknown todo (T-05).
- A title has 1 to 200 characters. The Worker removes the spaces at the two ends of a title first.
- `POST /api/todos` and `POST /todos`: the Worker makes the ULID of the new todo (D-34). A repeated request makes a second todo (D-36). After a response with status 202, the event store contains the todo. Thus do not send the request again (D-36, D-44).
- `GET /api/todos` and `GET /todos`: the todos come in ULID order, that is, in the order in which you added them. `limit` is 20 by default and 100 at most. `after` is the ULID of the last todo of the earlier page. `next` is the ULID of the last todo, or `null` on the last page (D-46). The web page has the links "Next page" and "First page".
- `POST /account/api-token` shows the new API token one time. The page has the header `cache-control: no-store` (D-136, T-02).
- An HTML form cannot send `PUT` or `DELETE`. Thus each web route for a change uses `POST` and a path for its action (D-136).
- Each error of a web route gets an error page with the status, in the layout of the pages (D-42, T-04). The error page of status 400 gives each field that is not valid.
- A ULID in the path that is not valid gets status 404 (D-35). If the body of the same request is not valid, the response gets status 400, not status 404. The reason: the controller validates the body before the handler loads the aggregate.
- If a consumer fails after a write of an API route, the response gets status 202 with the body `{ ulid }` (D-44, D-49). The field `ulid` is the ULID of the aggregate. The body is always `{ ulid }`, also if the normal body of the route has more fields. This response is not a problem response. On the web, the response is a page with status 202.
- After a response with status 202, the event store contains the events. Thus do not send the request again (D-36, D-44).
- Each HTML page and each error page of the Worker has two headers (D-128): `content-security-policy: default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`, and `x-content-type-options: nosniff`. The policy blocks each inline `script` element, each `style` element, each `style` attribute, and each file from another origin. Thus put CSS and scripts in files in `public/`. To permit more sources, change the constant of the headers in `src/lib/html.js`. The JSON responses and the static assets, for example `public/styles.css`, do not get these two headers (D-78).
- The error page of status 400 gives each field that is not valid, with the message of zod (D-136).

#### Problem responses

Each response for an error of an API route is a problem response: the form of RFC 9457, with the content type `application/problem+json` (D-42). Each response for an error of a web route is an error page (D-42). An error page is a small HTML page with the status, the HTTP status text, and the `detail` of the error.

A `ConsumerError` is the exception (D-44). Its response gets status 202, and it is not a problem response and not an error page. The API router returns JSON with the body `{ ulid }`. The web router returns an HTML page with the title `202 Accepted` and the text `The change is stored. A later step failed.` This page does not show the ULID of the aggregate.

The members of a problem response:

| Member | Value |
| --- | --- |
| `type` | Always `about:blank`. |
| `title` | The HTTP status text. |
| `status` | The HTTP status. |
| `detail` | A text about the error. For status 500, `detail` does not contain the message of the error (D-43). |
| `code` | A code for the cause of the error. The third column of the next table gives each value. |
| `errors` | Only for the code `VALIDATION`: the zod issues, each with `path`, `code`, and `message`. |

For example, the response of `POST /api/todos` for the body `{"title":""}`:

```json
{
  "type": "about:blank",
  "title": "Bad Request",
  "status": 400,
  "detail": "The request is not valid.",
  "code": "VALIDATION",
  "errors": [
    {
      "path": ["title"],
      "code": "too_small",
      "message": "Too small: expected string to have >=1 characters"
    }
  ]
}
```

#### Status of each error

The API router and the web router use the same table. A problem response gets the status and the `code`. An error page gets the same status (D-43):

| Error                                                  | Status | `code`                  |
| ------------------------------------------------------ | ------ | ----------------------- |
| `ConsumerError`                                        | 202    | No member `code` (D-44) |
| `ZodError`, or a body that is not JSON                 | 400    | `VALIDATION`            |
| `UNAUTHENTICATED`                                      | 401    | `UNAUTHENTICATED`       |
| `INVALID_CREDENTIALS`                                  | 401    | `INVALID_CREDENTIALS`   |
| `NOT_FOUND`, `INVALID_ULID`, `AGGREGATE_TYPE_MISMATCH` | 404    | `NOT_FOUND`             |
| `DOMAIN_RULE`                                          | 409    | `DOMAIN_RULE`           |
| `ConcurrencyError`                                     | 409    | `CONCURRENCY`           |
| `PAYLOAD_TOO_LARGE`                                    | 413    | `PAYLOAD_TOO_LARGE`     |
| Each other error, also `ZegError`                      | 500    | `INTERNAL`              |

- In the first column, each name in capital letters is an error code: the value of the property `code` of the error (D-43).
- `NOT_FOUND` and `DOMAIN_RULE` are the two error codes of the kit, on a plain Error (D-41). An example is `throw Object.assign(new Error('The user does not exist.'), { code: 'NOT_FOUND' });`. For these two error codes, `detail` is the text of the error. Thus give them only to an error with a text that an end user can read.
- `UNAUTHENTICATED` and `INVALID_CREDENTIALS` are the two error codes of the project (T-03). For these error codes, `detail` is also the text of the error. Each problem response with status 401 has the header `WWW-Authenticate: Bearer`. On the web, `UNAUTHENTICATED` gives status 303 to `/login`, not an error page. `INVALID_CREDENTIALS` comes only from `POST /login`.
- The third selector of the constant `BASE_SYNTAX` in `eslint.config.js` contains the list of the error codes of the kit. ESLint refuses an error code that is not in this list, for example `NOT_FUOND` (D-84). The rule `no-restricted-syntax` finds a wrong error code only in the form `Object.assign(new Error('...'), { code: '...' })`. It does not find an error code in a variable. To add an error code, add it to this list.
- `INVALID_ULID`, `AGGREGATE_TYPE_MISMATCH`, and `PAYLOAD_TOO_LARGE` are error codes of durable-events (D-43).
- The third column gives the member `code` of the problem response. The member `code` and the error code are different values. For example, the error code `INVALID_ULID` gives the member `code` `NOT_FOUND` (D-43).
- The response for a `ConsumerError` is not a problem response and not an error page (D-44). The section [Problem responses](#problem-responses) gives its body.
- For status 500, the router writes one log line with the fields `name`, `message`, `code`, `stack`, and `cause` of the error (D-72).
- The expression for these fields throws for a circular `cause`, a BigInt, a thrown Symbol, a thrown function, or a method `toJSON()` that throws (D-72). It also throws if the method `toJSON()` of the thrown value returns `undefined`. Then the kit writes no log line for the error, and the end user gets no response of the kit.
- With a valid API token, an unknown path under `/api` gets a 404 problem response (D-40). Without a valid API token, it gets status 401.
- With a valid session, a path outside `/api` that matches no file in `public/` and no web route gets a 404 error page (D-40, D-78). Without a valid session, it gets status 303 to `/login`.

## Deploy

The deploy is manual (D-91). Do these steps on your computer:

1. Give Wrangler access to your Cloudflare account:

   ```sh
   npx wrangler login
   ```

2. Run the check script. Make sure that it passes (D-82):

   ```sh
   npm run check
   ```

3. Deploy the Worker:

   ```sh
   npm run deploy
   ```

The script `deploy` runs `vite build`, then `wrangler deploy`. `wrangler deploy` uses the configuration that `vite build` writes to `dist/`. The field `exports` of `wrangler.jsonc` declares the Durable Object classes (D-61).

CAUTION: Before the first deploy to production, select the event store instances. The library does not move stored events. See [Rules for both groups](#rules-for-both-groups) (D-55).

Some changes need two deploys in production (D-91):

- Deploy a new event class before the code that records it.
- Deploy a new RPC method of a read-model class before the code that calls it.
- Deploy a new property of a return value of an RPC method before the code that reads it.
- If a schema change is not compatible with the old code, do it in two deploys. `AGENTS.md`, section durable-migrations, gives these changes (D-64).

A coding agent does not deploy (D-91). If the agent does not know if the project is in production, it asks you. If the project is in production, the agent makes two changes, and it tells you the order. Deploy the first change before the second change. If a change needs `replay()`, the agent tells you to run it (D-73). See [Admin calls](#admin-calls).

CAUTION: Do not roll back past a deploy that stored new events. The old code cannot load these events. See [Rules for both groups](#rules-for-both-groups) (D-91).

#### Deploy from GitHub Actions

This recipe deploys the Worker from a GitHub Actions workflow. The workflow runs the check script before the deploy (D-82, D-91). Wrangler reads the API token and the account ID from the environment variables `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

1. Make a Cloudflare API token. On the page "Account API tokens" of the Cloudflare dashboard, select "Create Token". Select the template "Edit Cloudflare Workers". Scope the token to the account of the Worker. The [Cloudflare docs](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/) give these steps.
2. In the settings of your GitHub repository, add two repository secrets for GitHub Actions:
   - `CLOUDFLARE_API_TOKEN`: the API token.
   - `CLOUDFLARE_ACCOUNT_ID`: the ID of your Cloudflare account.
3. Add the file `.github/workflows/deploy.yml`:

   ```yaml
   # Runs the check script, then deploys the Worker, when a person starts the workflow (D-82, D-91).
   name: deploy

   on:
     workflow_dispatch:

   permissions:
     contents: read

   jobs:
     deploy:
       runs-on: ubuntu-latest
       timeout-minutes: 15
       steps:
         - uses: actions/checkout@v5
         - uses: actions/setup-node@v5
           with:
             node-version-file: .nvmrc
             cache: npm
         - run: npm ci
         - run: npm run check
         - run: npm run deploy
           env:
             CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}
             CLOUDFLARE_ACCOUNT_ID: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
   ```

4. In the tab "Actions" of your GitHub repository, select the workflow "deploy". Then click "Run workflow".

## Recipes

A recipe gives the steps or the code for one task. The recipes in this section are for people (D-04). The steps for the row of the admin controllers in [Admin calls](#admin-calls) are an exception. After you approve the row, a coding agent can do these steps (D-73). The recipes for both groups are files in `docs/recipes/`. See [Rules for both groups](#rules-for-both-groups).

### Admin calls

An admin call is a call of one of these durable-events functions: `stats()`, `listBehind()`, `redeliver()`, `skip()`, or `replay()` (D-73).

- Each admin call uses one event store instance. By default, this is the instance `'global'` (D-55).
- Each admin call is async, and it returns a promise of the result.
- Each admin call has the options `store` and `binding`. `store` selects another event store instance. `binding` selects another Durable Object binding. By default, the call uses the values of `setupDurableEvents()`.
- An admin call runs only in the Worker, because it uses the binding `EVENT_STORE`.
- The kit has no admin routes (D-05). Thus, add the call to the code of the Worker. For example, add it to the controller of a route that only an admin can use. The project has an authentication guard (T-02). Add a check of the admin role in `src/http/guards/`. Then only an admin can use the route (D-135).
- The table `LAYERS` in `eslint.config.js` has no row for admin controllers (D-129, D-135). The row `controller` does not permit an admin call. Thus put the admin controllers in the file `src/http/controllers/api/admin.js`. Then add a row for this file. The steps are below. After you approve the row, a coding agent can do these steps (D-04, D-73).
- A coding agent does not run an admin call against a deployed Worker, for example in production or in staging. In `vite dev` and in the tests, it can run an admin call (D-04, D-73).
- If you put an admin call into a controller, catch the `ConsumerError` in the controller. The reason: the router gives status 202 to each `ConsumerError` (D-44). `replay()` and the method `redeliver()` of an aggregate class throw a `ConsumerError`.
- In an admin controller, write the errors of the admin call to the log. For a `ConsumerError`, write `error.toJSON()`. Then return your own response. The other controllers write no error to the log (D-72).
- `scheduled()` in `src/index.js` already calls `redeliver()` and `stats()` (D-79).

To add a row for the admin controllers to `LAYERS`:

1. Put the admin controllers in the file `src/http/controllers/api/admin.js`.
2. In `eslint.config.js`, add this row to `LAYERS`, directly after the row `controller`:

   ```js
   {
     name: 'admin controller',
     files: ['src/http/controllers/api/admin.js'],
     imports: ['#/aggregates/*.js', '#/consumers/projections/*.js'],
     packages: {
       'durable-events': ['ConsumerError', 'listBehind', 'redeliver', 'replay', 'skip', 'stats'],
       zod: ['z'],
     },
     syntax: [
       {
         selector: 'CallExpression[callee.property.name=/^(load|start|save)$/]',
         message: 'An admin controller does not load, start, or save an aggregate (D-21).',
       },
     ],
   },
   ```

   For the file `admin.js`, the rules of this row replace the rules of the row `controller`. The row permits the aggregate classes for the method `redeliver()`, and the projections for `replay()`. Its selector finds a call of `load()`, `start()`, or `save()` (D-21, D-84). It finds no other use of an aggregate or of a projection. Thus use an aggregate class only for `redeliver()`, and a projection only for `replay()`.

3. Add a self-test file for the row: `test/lint-fixtures/src/http/controllers/api/admin.js` (D-129). Put a disable comment before each line that breaks a rule. For example:

   ```js
   // A self-test file of the row "admin controller" (D-129).
   import UserAggregateRoot from '#/aggregates/UserAggregateRoot.js';
   // eslint-disable-next-line no-restricted-imports -- an admin controller dispatches no command (D-129)
   import { command } from '@otar/zeg';

   export async function loadUserController(request) {
     // eslint-disable-next-line no-restricted-syntax -- an admin controller loads no aggregate (D-21)
     return Response.json(await UserAggregateRoot.load(request.params.ulid));
   }
   ```

4. Run `npm run lint`.

A code block of this section that imports a file of `src/` uses the import alias of the file (D-127). Thus the import path does not depend on the folder of your file.

#### stats()

Signature: `stats({ store, binding } = {})`. The result is `{ databaseSize, lastSequence, pendingDeliveries, stoppedDeliveries }`: the values to monitor one event store instance.

```js
import { stats } from 'durable-events';

const { databaseSize, lastSequence, pendingDeliveries, stoppedDeliveries } = await stats();
```

- `databaseSize`: the size of the database in bytes.
- `lastSequence`: the sequence number of the last stored event.
- `pendingDeliveries`: the number of aggregates with a delivery that is not complete. This number includes the deliveries that run now.
- `stoppedDeliveries`: the number of deliveries that wait without an active lease. A healthy instance shows 0, also when it is busy. Use this value for an alert.

#### listBehind()

Signature: `listBehind({ store, binding, limit = 50, after } = {})`. The result is `{ rows, next }`: one page of the stopped deliveries, without payloads.

```js
import { listBehind } from 'durable-events';

const { rows, next } = await listBehind({ limit: 50 });
```

- Each row has the fields `aggregateUlid`, `aggregateType`, `position`, `failedVersion`, `eventUlid`, `type`, `sequence`, `failedAt`, and `error`.
- `failedVersion` is the version of the event that failed. It is `position + 1`.
- `next` is the value of `after` for the next page. On the last page, `next` is `null`.

#### redeliver()

Signature: `redeliver({ store, binding, limit = 100 } = {})`. The result is `{ aggregates, events, errors }`. The call delivers the stopped deliveries of one event store instance, the oldest first. `UserAggregateRoot.redeliver(aggregateUlid)` delivers the stopped delivery of one user.

```js
import { redeliver } from 'durable-events';
import UserAggregateRoot from '#/aggregates/UserAggregateRoot.js';

const { aggregates, events, errors } = await redeliver({ limit: 50 });

const userUlid = '01KBY8Z3J5R7T9VWXYZ0123456';
const delivered = await UserAggregateRoot.redeliver(userUlid);
```

- `aggregates` is the number of deliveries without an error. `events` is the number of delivered events.
- `errors` contains one `{ aggregateUlid, error }` item for each error. For a `ConsumerError`, write `error.toJSON()` to the log (D-72).
- `UserAggregateRoot.redeliver()` returns the number of delivered events. If a consumer fails, it throws a `ConsumerError`.
- Without consumers, `redeliver()` throws an error with the code `USAGE` (D-79).

#### skip()

Signature: `skip({ store, binding, aggregateUlid, version })`. The result is `{ skipped, position }`, and also `busy: true` if a delivery runs now. The call skips exactly one event: the failed event of a stopped delivery. Then no consumer gets this event again. `version` must be the `failedVersion` of the row of `listBehind()`. Else `skip()` throws an error with the code `USAGE`.

The library keeps no record of a skipped event. Thus, before you call `skip()`, write the row to the log:

```js
import { listBehind, skip } from 'durable-events';
import UserAggregateRoot from '#/aggregates/UserAggregateRoot.js';

// The first stopped delivery.
const { rows } = await listBehind({ limit: 50 });
const [row] = rows;
console.warn({ message: 'skip event', row });

const result = await skip({ aggregateUlid: row.aggregateUlid, version: row.failedVersion });
if (result.skipped) {
  // In the example, each aggregate is a user. Deliver the events after the skipped event.
  await UserAggregateRoot.redeliver(row.aggregateUlid);
}
```

- `skipped: true`: `skip()` skipped the event, and `position` is its version.
- `skipped: false` and `busy: true`: a delivery of this aggregate runs now. After 60 seconds, call `skip()` again.
- `skipped: false` without `busy`: all consumers have this event already, or there is no stopped delivery (`position: null`).

The alternative to `skip()` is to repair the consumer. After you repair the consumer and deploy the Worker, call `redeliver()`. See the section "Poison events" of the [durable-events README](https://github.com/otar/durable-events/blob/f894881c2b5385a63cd171fca4cbe9d57f0a82a0/README.md#poison-events).

#### replay()

Signature: `replay({ consumers, store, binding, after = 0, limit = Infinity } = {})`. The result is `{ lastSequence, events, done }`. The call gives the stored events of one event store instance to consumers again, in the order of storage. Use it to give the old events to a new consumer, or to repair a read model.

```js
import { replay } from 'durable-events';
import UsersProjection from '#/consumers/projections/UsersProjection.js';

const { lastSequence, events, done } = await replay({
  consumers: [UsersProjection],
  after: 0,
  limit: 500,
});
```

- `lastSequence` is the last sequence number that `replay()` examined. `events` is the number of events that the consumers got.
- If `done` is `false`, call `replay()` again with `after: lastSequence`. One request has limited time. Thus give a `limit`. Continue in the next request.
- Without `consumers`, `replay()` runs all consumers that do not have `static replay = false`. Each reactor has `static replay = false`, for example `WelcomeEmailReactor`. Thus a replay does not send the welcome emails again (D-57).
- If a consumer fails, `replay()` throws a `ConsumerError`. Repair the cause. Then call `replay()` with `after: error.resumeAfter`.
- The live deliveries continue during a replay. Before you call `replay()` for an empty read model, read the section "Replay and live deliveries" of the [durable-events README](https://github.com/otar/durable-events/blob/f894881c2b5385a63cd171fca4cbe9d57f0a82a0/README.md#replay-and-live-deliveries).
- `replay()` cannot fill a new column in a row that has a higher version than the event. The version guard refuses the older event (D-56). If old events must fill a new column, a coding agent tells you this limit and asks you what to do (D-91).

### Enable traces

Traces are off (D-77). The middleware function `traceDispatch` makes a span for each dispatch, for example `command ./commands/RegisterUser`. A span contains data only when traces are on.

1. In `wrangler.jsonc`, add the field `traces` to `observability`:

   ```jsonc
   {
     // ...
     "observability": {
       "enabled": true,
       "traces": {
         "enabled": true,
       },
     },
   }
   ```

2. Run the check script:

   ```sh
   npm run check
   ```

3. Deploy the Worker:

   ```sh
   npm run deploy
   ```

Then Cloudflare keeps the traces of the Worker, and you can query them in the Cloudflare dashboard.

### Secrets

The project needs no secrets (D-93). The store `AuthStore` keeps the password hashes and the hashes of the tokens (T-02). Use these steps for a secret that a project adds. The field `secrets.required` is part of this recipe (D-93). The example secret is `API_KEY`.

1. In `wrangler.jsonc`, add the name of the secret to the field `secrets`:

   ```jsonc
   {
     // ...
     "secrets": {
       "required": ["API_KEY"],
     },
   }
   ```

   With this field, `wrangler types` gets the names of the secrets from `wrangler.jsonc`, not from `.dev.vars` or `.env`. Thus the check script also passes in the CI workflow, where these files do not exist.

2. Write the types again (D-81):

   ```sh
   npx wrangler types
   ```

3. For the dev server and the tests, put the value into the file `.dev.vars`:

   ```text
   API_KEY=a-local-value
   ```

   `.gitignore` contains `.dev.vars*`. Thus git does not add this file to a commit. Without `.dev.vars`, the tests, the build, and the dev server write a warning that the secret has no value. The check script still passes.

4. For production, put the value into the Worker. Wrangler asks for the value:

   ```sh
   npx wrangler secret put API_KEY
   ```

5. In a handler, read the secret from `env`:

   ```js
   import { env } from 'cloudflare:workers';

   // In the method handle() of a handler:
   const apiKey = env.API_KEY;
   ```

6. Run the check script.

A local `.env` file can contain only variables for Wrangler, for example `CLOUDFLARE_API_TOKEN`. Without the field `secrets` and without a `.dev.vars` file, `wrangler types` also writes the names of these variables into `worker-configuration.d.ts` (D-81). If `wrangler.jsonc` has no field `secrets`, add `"secrets": { "required": [] }` to it. Then run `npm run fix`.

### Staging environment

The kit has no Wrangler environments (D-93). Local development and production use the same configuration in `wrangler.jsonc`. Use these steps for a staging environment.

1. In `wrangler.jsonc`, add the environment `staging` to the field `env`. An environment does not get the fields `durable_objects` and `secrets` from the top level. Thus write these fields again in the environment:

   ```jsonc
   {
     // ...
     "env": {
       "staging": {
         "durable_objects": {
           "bindings": [
             { "name": "EVENT_STORE", "class_name": "EventStore" },
             { "name": "USERS_READ_MODEL", "class_name": "UsersReadModel" },
           ],
         },
       },
     },
   }
   ```

   If the project has secrets, also add the field `secrets` to the environment. Without this field, `wrangler types` makes each secret optional, for example `API_KEY?: string`. The environment gets the other fields from the top level, for example `exports`, `triggers`, and `observability`.

2. Write the types again (D-81). Then run the check script:

   ```sh
   npx wrangler types
   npm run check
   ```

3. If the project has secrets, put each value into the staging Worker before the first deploy. The Worker does not exist yet. If Wrangler asks to create it, answer yes:

   ```sh
   CLOUDFLARE_ENV=staging npx wrangler secret put API_KEY
   ```

   Without these values, the first deploy of the staging Worker fails. As an alternative, give the values to the first deploy with `CLOUDFLARE_ENV=staging npm run deploy -- --secrets-file <file>`.

4. Deploy the staging environment:

   ```sh
   CLOUDFLARE_ENV=staging npm run deploy
   ```

   `vite build` reads `CLOUDFLARE_ENV`, and writes the configuration of the environment `staging` to `dist/`. Then `wrangler deploy` deploys this configuration.

The staging Worker gets the name of the Worker with the suffix `-staging`, for example `morning-fire-todo-staging`. It is a separate Worker with its own instances of each Durable Object class. Thus it has its own events and its own read models. Without `CLOUDFLARE_ENV`, `npm run deploy` deploys production. `CLOUDFLARE_ENV=staging npm run dev` starts the dev server with the configuration of the environment `staging`.

To deploy the staging environment from GitHub Actions, add `CLOUDFLARE_ENV: staging` to the `env` of the step `npm run deploy` (see [Deploy from GitHub Actions](#deploy-from-github-actions)).

### Update a dependency

The kit has no automatic update tool (D-17). Each version is exact: a full commit SHA or an exact version number (D-10, D-12). `package-lock.json` is in the repository.

Change `package-lock.json` only with npm 10. Then `npm ci` works with npm 10 and with npm 11 (D-12). The steps below run npm 10 with `npx npm@10`.

To update one of the three libraries to a new commit:

1. In `package.json`, change the commit SHA of the library to the full SHA of the new commit (D-10).
2. Install the new commit:

   ```sh
   npx npm@10 install
   ```

3. Run the check script.
4. Change the version list in [Versions](#versions) (D-13).
5. `AGENTS.md`, the recipe files in `docs/recipes/`, and this file link to the docs of the library at the commit SHA (D-113). `AGENTS.md` also gives the SHA in the sentence "The kit pins commit" of each library. Change the SHA in these links and in this sentence.
6. Do not change the table of D-10 in `docs/decisions.md`. It records the kit (D-116).

To update a tool, or `zod`, or `itty-router`, to a new version:

1. Install the new version. The option `--save-exact` writes the version without `^` or `~` (D-12). For a package in `devDependencies`, also give `--save-dev`:

   ```sh
   npx npm@10 install --save-exact --save-dev <package>@<version>
   ```

   For `zod` and `itty-router` in `dependencies`:

   ```sh
   npx npm@10 install --save-exact <package>@<version>
   ```

2. If the package is `wrangler`, write the types again (D-81). `wrangler types --check` also compares the workerd version in the header of `worker-configuration.d.ts`.

   ```sh
   npx wrangler types
   ```

3. Run the check script.
4. Change the version list in [Versions](#versions) (D-13).

The range of `engines.node` contains only the Node.js versions that Vitest, ESLint, `@eslint/js`, espree, and eslint-scope accept. It also contains only the Node.js versions that accept an import that starts with `#/` (D-14). After an update of one of these packages, compare their `engines` fields with this range.

## Limits

- The app has no password reset, no check of the email address, no change of the email address or of the password, and no delete of an account.
- The app cannot erase an email address from the event store. The event `UserRegistered` contains the email address, and durable-events cannot change or erase a stored event. The project has no method for personal data now (D-73, T-08).
- The welcome email is only a log line. The project has no email service (D-58).
- The log-in has no rate limit, and it does not lock an account after wrong passwords. Before you use the app in production, add a rate limit for `POST /login`, for example a rate limiting rule of Cloudflare.
- "Log out" ends only the session of the browser. There is no list of the sessions.
- Each error of a web form shows an error page, not the form with the error. Use the back button of the browser to go back to the form.
- The todos come in the order in which you added them. With more than 20 todos, a new todo is on a later page of `/todos`.
- One instance, `'global'`, of each of `UsersReadModel`, `TodosReadModel`, and `AuthStore` keeps all data (D-62). Thus all writes and all reads of one class go to one instance.
- If a consumer fails after a sign-up, the account exists, and the log-in operates. The account page can show status 404 until the cron trigger delivers the event again (D-24, D-44).

## Rules for both groups

Each rule for both groups, people and coding agents, is in `AGENTS.md` or in a recipe file in `docs/recipes/` (D-04). The steps for the row of the admin controllers in [Admin calls](#admin-calls) are an exception (D-73). Before you change the code or deploy the Worker, read these rules:

- Before the first deploy to production, select the event store instances (D-55): [AGENTS.md, Rules for both groups](AGENTS.md#rules-for-both-groups).
- Before the project stores the first event with personal data, select its method for personal data (D-73): [AGENTS.md, Personal data](AGENTS.md#personal-data).
- Change an event with an upcaster and `formerNames` (D-73): [docs/recipes/change-an-event.md](docs/recipes/change-an-event.md).
- Guard against lost updates with `ETag` and `If-Match` (D-73): [docs/recipes/guard-against-lost-updates.md](docs/recipes/guard-against-lost-updates.md).
- Do not roll back past a deploy that stored new events (D-91): [AGENTS.md, Rollbacks](AGENTS.md#rollbacks).

## Versions

The three libraries are git dependencies with a full commit SHA, because they are not on npm (D-10). For these libraries, the column "Version" also gives the version in their `package.json`. All other packages have exact versions (D-12, D-13).

| Package | Version | Field of `package.json` |
| --- | --- | --- |
| `@otar/zeg` | 0.1.0, commit `f9a61454e9d61e33f7edf32a3961ef0e92c178af` | `dependencies` |
| `durable-events` | 0.5.0, commit `f894881c2b5385a63cd171fca4cbe9d57f0a82a0` | `dependencies` |
| `durable-migrations` | 0.1.0, commit `46b6820d127bb3f5f4c358eb9e130e0861d29b81` | `dependencies` |
| `itty-router` | 5.0.24 | `dependencies` |
| `zod` | 4.6.7 | `dependencies` |
| `@cloudflare/vite-plugin` | 1.72.1 | `devDependencies` |
| `@cloudflare/vitest-plugin` | 1.10.3 | `devDependencies` |
| `@eslint/js` | 10.0.1 | `devDependencies` |
| `@vitest/coverage-istanbul` | 5.1.2 | `devDependencies` |
| `eslint` | 10.16.0 | `devDependencies` |
| `globals` | 17.15.0 | `devDependencies` |
| `prettier` | 3.10.2 | `devDependencies` |
| `typescript` | 7.0.2 | `devDependencies` |
| `vite` | 8.4.1 | `devDependencies` |
| `vitest` | 5.1.2 | `devDependencies` |
| `wrangler` | 4.171.0 | `devDependencies` |

Node.js: the field `engines.node` is `^24.14.0 || >=26.0.0` (D-14). The file `.nvmrc` contains `24`. The package manager is npm.

## License

MIT (D-07). See [LICENSE](LICENSE).
