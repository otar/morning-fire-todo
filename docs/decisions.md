# morning-fire: decisions

This file lists the decisions for morning-fire, a starter kit for Cloudflare Workers in JavaScript. Each decision has an ID. The later documents and the code comments refer to these IDs.

The owner made the decisions in thirty-two rounds of questions from 2026-12-05 to 2026-12-22. Round 7 answered the open points of the review of revision 1. Round 8 answered the open points of the phase 2 reviews. Round 9 selected the way of the test deploy. Round 10 answered the open points of the phase 3 reviews. Round 11 answered the open points of the correction of `AGENTS.md`. Round 12 answered the open points of the recipe tests and of the reviews of revision 4. Round 13 answered the open points of the second recipe tests and reviews. Round 14 answered the open points of the third recipe tests and reviews. Round 15 answered the open points of D-11 after the CI run of the pull request. Round 16 answered the open points of the change of the files in `src/http/`, of the aggregate methods, and of the consumer folders. Round 17 answered the open points of the import aliases, of the helper files, of the HTML pages, and of the migrations. Round 18 answered the open points of the single import alias `#/`. Round 19 selected five changes that make the kit simpler and faster to work in, and answered their open points. Round 20 selected the checks of the layers, and answered their open points. Round 21 answered the open points of the review of these checks. Round 22 answered the open points of the final review of these checks. Round 23 answered the open points of the verification of the answers of round 22. Round 24 answered the open points of the review of the changes of round 23. Round 25 selected the generic patterns of the project morning-fire-todo, and answered their open points. Round 26 answered the open points of the review of revision 11. Round 27 selected the names of the routes, and answered their open points. Round 28 selected one declaration for each route. Round 29 answered the open points of the section "Why Morning Fire?" of `README.md`. Round 30 selected one table for the names of the instances, and answered its open points. Round 31 corrected the JSDoc type of this table. Round 32 selected the update of durable-events without `forget()`, and answered its open points.

Some decisions come from the proposal table of the brainstorm, and the owner did not reject them. Some decisions add an exact detail to an answer of the owner. Some decisions come from the documentation of a library, or from a choice of phase 2. These decisions have the mark **(detail)**. In a decision, the mark applies to the text after it.

When the owner approves phase 1, the owner also approves the details of revisions 1 and 2. When the owner approves phase 2, the owner also approves the changes of revision 3. When the owner approves phase 3, the owner also approves the changes of revision 4.

To change a decision, change this file first. Then change the documents and the code that refer to it. The section "History" at the end lists the revisions of this file.

This copy of the file is in the project morning-fire-todo. An ID with `D-` is a decision of the kit. An ID with `T-` is a decision of the project. The section [Project: morning-fire-todo](#project-morning-fire-todo) gives the decisions T-01 to T-08. A decision of the kit that the project changes refers to the decision of the project (D-116).

## Terms

- **Owner:** the person who makes the decisions of the kit.
- **Kit:** this repository.
- **Kit release:** the merge of the pull request from `feat/starter-kit` into `main` (D-132).
- **Project:** a repository that starts as a copy of the kit.
- **End user:** a person or a program that sends requests to the API of a project.
- **Example:** the users feature of the kit (D-45, D-52).
- **User:** the example aggregate `UserAggregateRoot` and its data.
- **The three libraries:** Zeg, durable-events, and durable-migrations.
- **Spike:** the throwaway project of 2026-12-05 that combined the three libraries in one Vite build (fact 1).
- **Review kit:** the throwaway project of the review of revision 1 (fact 20).
- **ULID:** an ID of 26 capital Crockford base32 characters. ULIDs sort in the order of their time. durable-events makes a ULID with `ulid()`. `isUlid()` returns `true` only for a valid ULID.
- **Message, kind, command, query, dispatch, handler, pair, key, middleware function, background command, glob output:** the terms of Zeg (Zeg `docs/decisions.md`, section Terms).
- **Glob folder:** a folder that `import.meta.glob` reads: `src/commands/`, `src/queries/`, `src/events/`, `src/consumers/projections/`, or `src/consumers/reactors/` (D-123).
- **Aggregate, event, consumer, event store, delivery:** the terms of durable-events.
- **Aggregate type:** the class of an aggregate, for example `UserAggregateRoot` (D-47).
- **Upcaster:** a function in `static upcasters` of an event class. It changes the fields of a stored event by one version. durable-events runs the upcasters each time it reads a stored event (D-73).
- **Projection:** a consumer that writes a read model. Its file is in `src/consumers/projections/` (D-124).
- **Reactor:** a consumer that dispatches a follow-up command. Its file is in `src/consumers/reactors/` (D-124).
- **Outside effect:** a change outside the event store, the read models, and the stores, for example an email or a call to a webhook.
- **Idempotency key:** a value in a command for an outside effect. If two commands have the same idempotency key, the service of the outside effect (for example an email service) does the work only one time (D-28, D-57). This is not the Zeg term "key".
- **Read model:** the data that query handlers read.
- **Read-model class:** a SQLite Durable Object class that keeps one read model (D-60).
- **Instance:** one Durable Object of a Durable Object class, with its own storage. An example is the instance `'global'` of `UsersReadModel` (D-62). An event store instance is an instance of `EventStore` (D-55).
- **Key of a read model or of a store:** the object that a caller gives to `readModel()` or to `store()`, for example `{ ownerUlid }`. The table `NAMES` of `src/lib/durableObjects.js` makes the name of the instance from it (D-139). This is not the Zeg term "key".
- **Version guard:** a condition of a read-model write. The write changes a row only if the version of the event is higher than the version in the row.
- **Migration:** a SQL change of the database of a read-model class or of a store. durable-migrations runs it. This is not the Wrangler field `migrations` (D-61).
- **Object key:** a key of a JavaScript object, for example the name of a migration in the object literal of the migrations (D-64). This is not the Zeg term "key".
- **Route:** an HTTP method and a path, and the controller that itty-router calls for them (D-47).
- **API route:** a route with a path under `/api`. Its controller returns JSON (D-40).
- **Web route:** a route with a path outside `/api`. Its controller returns an HTML page, or a redirect after a change (D-40, D-136).
- **Route name:** the name that `named()` of `src/lib/routes.js` gives to a route, for example `users.show` (D-141).
- **Controller:** the function that itty-router calls for a route. A controller validates the input, makes a message, and dispatches the message (D-48).
- **Authentication guard:** a function in the option `before` of the API router and of the web router. It makes sure that a request is authenticated before a controller runs. Its file is `src/http/guards/authentication.js`. Each other access check, for example the check of the admin role, is a function in the same folder. The kit has no authentication guard (D-121, D-135).
- **Middleware:** only a Zeg middleware function, in `src/middleware/` (D-70). The itty-router docs use the word "middleware" for a function in the option `before`. In the kit, such a function is the authentication guard or an access check in `src/http/guards/` (D-135).
- **Problem response:** a response in the form of RFC 9457, with the content type `application/problem+json` (D-42).
- **Error page:** a small HTML page with the status of an error. The web router returns it (D-42). After a `ConsumerError`, the web router returns a page of the same form with status 202 (D-44).
- **Error code:** the value of the property `code` of an error, for example `NOT_FOUND` or `INVALID_ULID`. The error codes of the kit are `NOT_FOUND` and `DOMAIN_RULE` (D-41). The member `code` of a problem response is a different value (D-43).
- **Helper:** a function or a class in `src/lib/` that other files of the kit use (D-121). The kit has the HTML helpers in `src/lib/html.js` (D-128), the stub helpers in `src/lib/durableObjects.js` (D-139), and the URL helpers in `src/lib/routes.js` (D-141).
- **Layer:** a kind of file in `src/`, for example the controllers or the aggregates. Each row of the table `LAYERS` in `eslint.config.js` is one layer (D-129).
- **Read-model binding:** the binding of a read-model class in `wrangler.jsonc`, for example `USERS_READ_MODEL` (D-129).
- **Self-test file:** a file in `test/lint-fixtures/`. It contains lines that break the ESLint rules of D-84, D-129, D-134, D-135, D-139, D-140, and D-141. Each such line has a disable comment (D-129).
- **Import alias:** an import path that starts with `#/`, for example `#/events/UserRegistered.js`. The prefix `#/` stands for the folder `src/`. The field `imports` of `package.json` defines it (D-127).
- **Worker entry:** `src/index.js`, the `main` file of `wrangler.jsonc` (D-120).
- **Admin call:** a call of one of these durable-events functions: `stats()`, `listBehind()`, `redeliver()`, `skip()`, or `replay()`.
- **Admin controller:** a controller in the file `src/http/controllers/api/admin.js` that contains an admin call. It makes no message. The kit has no admin controller (D-05, D-129).
- **Recipe:** a section of `README.md`, or a file in `docs/recipes/`, that gives the steps or the code for one task. This is not the Zeg term "recipe".
- **Script:** an npm script in `package.json`, for example `check`. The word "command" alone means only a Zeg command. "Shell command" is a separate term.
- **Shell command:** a command line that is not an npm script, for example `npx wrangler types`.
- **Check script:** `npm run check` (D-82).
- **Dev server:** the local server that `npm run dev` starts with `vite dev` (D-118).
- **Log line:** one entry in the log. Each log line of the kit code is one JSON object (D-77).
- **Email address:** the value of the field `email`, for example `a@example.com`. The word "email" means a message that a person gets.
- **Work session:** the session of the coding agent that made the kit in phase 3 (D-92).
- **Primary key:** the column `PRIMARY KEY` of a table of a read model. This is not the Zeg term "key".
- **Reservation pattern:** a separate step that reserves a unique value, for example an email address, before an aggregate uses it (D-53).
- **Store:** a SQLite Durable Object class in `src/stores/` that keeps data that must not be in an event, for example password hashes. The kit has no store (D-137). The project has one store: `AuthStore` (T-02).
- **Session:** a log-in of a person on the web. The session cookie contains the session token. The store keeps only the hash of the token (T-02).
- **API token:** a token in the header `Authorization: Bearer <token>` of an API request. Each person has at most one API token (T-02).
- **View:** a function in `src/views/` that makes HTML with the tag `html`: a layout, a page view, or a partial (D-140).

## Scope

- **D-01** The kit is a template repository for one Cloudflare Worker. It contains a JSON API under `/api`, web routes outside `/api`, static assets from `public/`, the example, and tests. It also contains `README.md`, `AGENTS.md`, the recipe files in `docs/recipes/`, `CLAUDE.md`, and this file.
- **D-02** The kit uses these libraries and tools: Vite with `@cloudflare/vite-plugin`, Zeg, zod, durable-events, durable-migrations, and itty-router.
- **D-03** The kit has no TypeScript source files. All source files and test files are `.js` files. TypeScript is only a tool for type checks (D-80). **(detail)** One generated declaration file, `worker-configuration.d.ts`, is in the repository (D-81).
- **D-04** Coding agents are the main readers of the kit. People are the second group of readers. Each rule for both groups is in `AGENTS.md` or in a recipe file in `docs/recipes/`. `README.md` links to each of these rules. A recipe that only a person runs, for example a deploy or an admin call against a deployed Worker, is in `README.md`.

  The steps for the row of the admin controllers are an exception. An agent does these steps, but they are in the section "Admin calls" of `README.md` (D-73).

  **(detail)** Each other rule has one place. A rule for agents is in `AGENTS.md` or in a recipe file in `docs/recipes/` (D-111). A rule for people is in `README.md` (D-110).

- **D-05** The kit has no admin routes, no generator scripts, no frontend framework, and no D1 database. `htmlPage()` sets two security headers on each HTML page and each error page of the Worker (D-128). **(detail)** The kit also has no authentication of end users, no CORS, and no rate limits. It has no OpenAPI output and no Cloudflare Queues. `AGENTS.md` shows the place for authentication: an authentication guard (D-114, D-135). The JSON responses and the static assets get no security header, and the kit has no file `public/_headers` (D-78, D-128). The project adds the authentication of end users (T-02).
- **D-06** The name of the kit is `morning-fire`. The repository is `otar/morning-fire`. The owner marks it as a template repository in the GitHub settings. A new project starts with "Use this template" or with `git clone`. `README.md` gives the steps to rename a project. These steps replace step 1 of the quick start with a clone of the project repository. Their last step removes the section "Rename a project". Then `README.md` describes only the project (D-116). **(detail)** For a project from `git clone`, the rename steps also change the remote `origin`.
- **D-07** **(detail)** The license is MIT, the same as the three libraries.

## Dependencies

- **D-10** The kit gets the three libraries as git dependencies. Each dependency has a full commit SHA. The kit does not use npm versions of these libraries, because they are not on npm (fact 2).

  | Package | Dependency |
  | --- | --- |
  | `@otar/zeg` | `github:otar/zeg#f9a61454e9d61e33f7edf32a3961ef0e92c178af` |
  | `durable-events` | `github:otar/durable-events#f894881c2b5385a63cd171fca4cbe9d57f0a82a0` |
  | `durable-migrations` | `github:otar/durable-migrations#46b6820d127bb3f5f4c358eb9e130e0861d29b81` |

- **D-11** The owner makes the repository `otar/durable-events` public before the kit release. This task is done: the repository is public. **(detail)** On 2026-12-06, the CI workflow (D-90) of the pull request got the repository without GitHub credentials. Thus `npm install` and `npm ci` need no credentials.
- **D-12** `package-lock.json` comes from npm 10. Thus `npm ci` works with npm 10 and with npm 11 (fact 26). Each step that changes `package-lock.json` runs npm 10, for example `npx npm@10 install`. CI does not check this rule. **(detail)** All other dependencies have exact versions, without `^` or `~`. The repository contains `package-lock.json`. The reason: each new project starts with the versions that the kit tested (D-13).
- **D-13** `README.md` lists the version of each package. Phase 2 selected the versions of the tools in the second table. Phase 3 does not select new versions.

  **(detail)** The kit starts with the versions of the two tables. The spike passed with the versions of the first table, except itty-router (fact 1). The review kit passed with itty-router 5.0.24 (fact 20). The versions of the second table were the newest versions on 2026-12-05. The check script passed with these versions in the phase 2 review. Phase 3 makes sure that the git install of D-10 works.

  | Package                     | Version |
  | --------------------------- | ------- |
  | `vite`                      | 8.4.1   |
  | `@cloudflare/vite-plugin`   | 1.72.1  |
  | `wrangler`                  | 4.171.0 |
  | `vitest`                    | 5.1.2   |
  | `@cloudflare/vitest-plugin` | 1.10.3  |
  | `zod`                       | 4.6.7   |
  | `itty-router`               | 5.0.24  |

  The versions that phase 2 selected:

  | Package                     | Version |
  | --------------------------- | ------- |
  | `eslint`                    | 10.16.0 |
  | `@eslint/js`                | 10.0.1  |
  | `globals`                   | 17.15.0 |
  | `prettier`                  | 3.10.2  |
  | `typescript`                | 7.0.2   |
  | `@vitest/coverage-istanbul` | 5.1.2   |

- **D-14** The field `engines.node` in `package.json` is `^24.14.0 || >=26.0.0`. The reason: Vitest 5.1.2 accepts only `^22.12.0 || ^24.0.0 || >=26.0.0`. ESLint 10.16.0, `@eslint/js` 10.0.1, espree, and eslint-scope accept only `^20.19.0 || ^22.13.0 || >=24`. Node.js accepts an import alias only from versions 24.14.0 and 25.4.0 (D-127, fact 35). The range of the kit contains only the versions that are in all three ranges. Wrangler 4.171.0 accepts all of this range (fact 16).

  **(detail)** The package manager is npm. The file `.nvmrc` contains `24`.

- **D-15** **(detail)** `dependencies` contains the packages that the Worker bundle contains: the three libraries, `zod`, and `itty-router`. `devDependencies` contains the tools.
- **D-16** **(detail)** The kit does not use `@cloudflare/vitest-pool-workers`. This package is deprecated, and it supports only Vitest 4 (fact 19). `AGENTS.md` forbids it, because many guides on the web still use it.
- **D-17** **(detail)** The kit has no automatic update tool, for example Renovate or Dependabot. `README.md` gives the steps to update a git dependency to a new commit, and a tool to a new version. After an update of `wrangler`, the steps run `npx wrangler types` again (D-81). Each update also changes the version list of D-13.

## Jobs of the libraries

- **D-20** Each library has one job:

  | Library | Job |
  | --- | --- |
  | itty-router | Finds the route for a request: an API route under `/api`, or a web route. |
  | zod | Validates the input of a route (D-30). |
  | Zeg | Dispatches each write as a command and each read as a query. |
  | durable-events | Keeps the events of the aggregates, and delivers new events to the consumers. |
  | durable-migrations | Runs the migrations of each read-model class (D-63). |

- **D-21** A controller makes a message and calls `command()` or `query()`. A controller does not load an aggregate, and it does not read a read model.
- **D-22** A command handler loads or starts one aggregate, calls one method of the aggregate, and calls `save()`. A command handler for an outside effect is the exception: it uses no aggregate. The example has one such handler: `SendWelcomeEmailHandler` (D-58). A command handler that changes only a store is a second exception. It uses no aggregate (D-137).

  **(detail)** A command handler changes one aggregate only. To change a second aggregate, a reactor dispatches a second command (D-24). The handler calls the method of the aggregate and `save()` in one chain (D-138).

- **D-23** A query handler reads only read models. It does not load an aggregate.
- **D-24** Usually, consumers run after `save()`, in the same request. A projection writes a read model. A reactor dispatches a follow-up command. **(detail)** If another request holds the delivery lease of the aggregate, that request delivers the events. After a consumer error, the next `save()` of the aggregate or the cron trigger (D-79) delivers them. Thus, after a response with a 2xx status, a read model can still contain the old data.
- **D-25** **(detail)** Zeg dispatches run only in the Worker: in controllers and in consumers. Consumers also run in `scheduled()` (D-79). A handler does not call `command()` or `query()`. A follow-up command comes from a reactor (D-24). A Durable Object class never calls `command()` or `query()`. The reason: all writes start in the Worker, and a read-model class keeps only its own read model.
- **D-26** A handler imports only `env` from `'cloudflare:workers'`, for the bindings (D-129). For work after the response, a handler does not call `waitUntil()`. A project uses a background command (D-71). **(detail)** Zeg gives no context to handlers. Thus a controller puts all request data that a handler needs into the message. The kit keeps no request data in module-level variables, because one isolate serves many requests at the same time.
- **D-27** **(detail)** The flow of a write and a read in the example:

  ```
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

- **D-28** **(detail)** The log line of `SendWelcomeEmailHandler` contains `userUlid` and `idempotencyKey`. It does not contain the email address, because the email address is personal data. If a project adds an email service, the handler must give `idempotencyKey` to the service. Then a second delivery of the same event does not send a second email.
- **D-29** **(detail)** A command handler returns nothing, because Zeg gives `undefined` to the caller of `command()`.

## Validation and messages

- **D-30** zod validates input only in the controllers. Messages have no schema. Each controller writes its `z.object()` inline, in the controller function. The schema uses the zod functions directly, for example `z.email()` and `z.ulid().uppercase()` (D-35). The kit has no shared zod schemas. **(detail)** Each controller has its own zod schema for the request body and for the query string. zod does not validate a ULID in a path, and the controller does not examine it (D-35).
- **D-31** Commands that a reactor dispatches get no validation. **(detail)** The reactor makes the message from the data of an event. The aggregate recorded this data from validated input.
- **D-32** The kit uses the classic `zod` API in all files. It does not use `zod/mini`. **(detail)** The reason: `zod/mini` throws `$ZodError`, and `$ZodError` is not `instanceof ZodError` from `zod` (fact 9). Thus one API keeps one error class. The classic API is 19 KB larger after gzip (fact 10).
- **D-33** **(detail)** A message class is a named class with one constructor parameter: an object with named fields. The constructor copies each field to the message. For example: `new RegisterUser({ userUlid, email })`. The reason: a new field does not change the order of other parameters. Zeg rejects a plain object as a message (fact 5). Thus the controller always uses `new`.
- **D-34** A create controller makes the ULID of the new aggregate with `ulid()` of durable-events. The request body has no ULID. The controller puts the ULID into the message, and it returns the ULID in the response with status 201. A web route for a create returns status 303, not 201 (D-136). **(detail)** The zod schema of the body has no field `ulid`. zod removes each unknown field. Thus a field `ulid` in the body changes nothing.
- **D-35** A path contains only ULIDs. Each other value of a request is in the query string or in the body, and a zod schema validates it (D-30). The reason: itty-router does not decode the values of a path, and `decodeURIComponent()` throws a `URIError` for a bad percent code.

  A controller does not examine a ULID in a path. It puts `request.params.ulid` into the message. A path value that is not a ULID gets status 404:
  - On a write, the handler loads the aggregate. `load()` of durable-events throws an error with the code `INVALID_ULID` (D-43).
  - On a read, the read model has no row for the value. Thus the query handler throws an Error with the code `NOT_FOUND` (D-41).

  A different rule applies if the handler of a route does not load the aggregate of the path ULID and does not read its row. The controller of such a route calls `isUlid()` of durable-events. If the value is not a ULID, the controller throws an Error with the code `NOT_FOUND`, and the response gets status 404. The kit has no such route, and it has no helper file for this check.

  A zod schema validates a ULID in a body or in a query string with `z.ulid().uppercase()`. If the ULID is not valid, the response gets status 400. This is an error of the input. `.uppercase()` is always necessary, because `z.ulid()` also accepts small letters (fact 31).

  **(detail)** The durable-events README says: use `isUlid()` before `load()`. The kit does not use this pattern, because `load()` does the same check, and the response gets the same status (D-43). The results of this decision:
  - For a read request with a path value that is not a ULID, the `detail` of the 404 response is the text of the handler. An example is `The user does not exist.`
  - A request with a path value that is not a ULID dispatches the message. Thus `logDispatch` writes one log line for it (D-72). A `GET` request of this type also calls one RPC method of the read-model class.
  - zod validates the body before the handler loads the aggregate. A write request can have a body that is not valid and a path value that is not a ULID. Thus such a request gets status 400, not status 404.

  `isUlid()` accepts only capital letters. A read model compares the bytes of the ULIDs. Thus a ULID with small letters in a query string is not valid. A ULID that is not valid gets the issue code `invalid_format`. One value can get two issues: `Invalid ULID` and `Invalid uppercase` (fact 31). The ESLint rule `no-restricted-syntax` finds a call `z.ulid()` or `z.string().ulid()` without `.uppercase()` directly after it (D-84). One route test of the kit is a second protection (D-86).

- **D-36** The kit has no protection against a repeated create request. The controller makes a new ULID for each request (D-34). Thus a repeated request makes a second aggregate. `RegisterUserHandler` only calls `start()`, `register()`, and `save()`. **(detail)** After a response with status 202, the event store contains the user (D-44). Thus the end user does not send the request again. A project that must accept a repeated create request can use the pattern of the durable-events README, section "A create request that comes again".

- **D-37** A controller validates the body with `z.object({ ... }).parse(await request.json().catch(() => null))`. `describeError()` has no branch for `SyntaxError`. **(detail)** For a form, a web controller uses `request.formData()` in place of `request.json()` (D-136). If the body of a request is not JSON, `request.json()` rejects, and `.catch(() => null)` gives `null` to zod. Then zod throws a `ZodError` with one issue: `{ path: [], code: 'invalid_type', message: 'Invalid input: expected object, received null' }` (fact 31). Thus the response gets status 400 with the code `VALIDATION`, and the member `errors` contains this issue (D-42, D-43). Without `.catch(() => null)`, a body that is not JSON gets status 500. The ESLint rule `no-restricted-syntax` finds `request.json()` and `req.json()` without `.catch()` directly after it (D-84). For a parameter with another name, only a route test with a body that is not JSON finds this mistake (D-86). The text of the issue comes from zod 4.6.7. Thus such a test does not compare the message of the issue.
- **D-38** An event with no fields has no constructor, for example `export default class UserDeactivated {}`. **(detail)** An event class with fields has one constructor parameter: an object with named fields, the same form as a message class (D-33). For example: `new UserRegistered({ email })`.
- **D-39** **(detail)** A message class and a handler class are each the default export of their file. A JSDoc `@param` of the constructor gives the type of each field of a message. The parameter `message` of `handle(message)` has the JSDoc type of its message class. Thus the type check finds a wrong field (D-80).

## HTTP

- **D-40** The kit uses itty-router 5. `src/http/router.js` contains the configuration of the routers, but no route. Each routes file exports a function that gets a router and adds its routes: `apiRoutes(router)` in `src/http/routes/api.js`, and `webRoutes(router)` in `src/http/routes/web.js`. The API routes have the base path `/api`. The web routes have each other path. The main router sends each request under `/api` to the API router, and each other request to the web router. A request outside `/api` that matches no asset and no web route gets an error page with status 404 (D-42, D-78). A controller catches no error. The function in the option `catch` of the API router and of the web router changes each error into a response. For a `ConsumerError`, this function returns a response with status 202 (D-44).

  **(detail)** The kit uses the export `Router`. `src/http/router.js` makes three routers:
  - The API router has the base path `/api`. The function in its option `catch` is `toProblem()`. It changes each error into a problem response (D-42). A `ConsumerError` is the exception: `toProblem()` returns JSON with status 202 (D-44). The function in its option `finally` returns a 404 problem response if no API route returns a response.
  - The web router has no base path. The function in its option `catch` is `toErrorPage()`. It changes each error into an error page (D-42). A `ConsumerError` is the exception: `toErrorPage()` returns an HTML page with status 202 (D-44). The function in its option `finally` returns a 404 error page if no web route returns a response. This applies to the paths outside `/api` that match no asset (D-78).
  - The main router uses the pattern `/api/*` for the API router, and the pattern `*` for the web router. The Worker entry gives each request to the main router.

  The reason for the functions in the option `finally`: `Router` has no default 404 (fact 21).

- **D-41** The kit has two error codes: `NOT_FOUND` and `DOMAIN_RULE`. The error code is the property `code` of a plain Error: `throw Object.assign(new Error('The user does not exist.'), { code: 'NOT_FOUND' });`. The kit has no file `src/lib/errors.js`.
  - `NOT_FOUND`: a query or a command does not find its aggregate or its row. The response gets status 404.
  - `DOMAIN_RULE`: an aggregate method or a command handler refuses the command, because a rule of the domain does not permit it. The response gets status 409.

  The project adds two error codes for the authentication (T-03):
  - `UNAUTHENTICATED`: the authentication guard refuses the request. The response gets status 401. On the web, the response sends the browser to the page to log in.
  - `INVALID_CREDENTIALS`: the email address or the password of a log-in is not correct. The response gets status 401.

  The member `detail` of the response is the text of the error (D-43).

  **(detail)** `describeError()` reads only the property `code` of such an error. Thus an Error from each source with one of these two error codes gets status 404 or 409. The response shows the text of this Error in `detail`. No library of the kit uses these two error codes. `describeError()` has no guard for an error from another source. Thus this rule applies. Give these error codes only to an error with a text that an end user can read. An error with a wrong code, for example `NOT_FUOND`, gets status 500. The ESLint rule `no-restricted-syntax` finds a wrong code in the form `Object.assign(new Error('...'), { code: '...' })` (D-84). It does not find a code in a variable, and `tsc` does not find a wrong code. Then only a test finds it (D-86).

- **D-42** Each response for an error of an API route is a problem response (RFC 9457, `application/problem+json`). Each response for an error of a web route is an error page: a small HTML page with the status. A `ConsumerError` is the exception. Its response has status 202, and it is not a problem response and not an error page (D-44). **(detail)** The members of a problem response are `type` (always `about:blank`), `title` (the HTTP status text), `status`, `detail`, and the extension member `code`. For a validation error, the extension member `errors` contains the zod issues (`path`, `code`, `message`). An error page contains the status, the HTTP status text, and the `detail` of the error. The page view `errorPage()` makes each error page in the layout (D-140). The error page of status 400 also gives each field that is not valid, with the message of zod (D-136). Each error page has the two headers of `htmlPage()` (D-128). After a `ConsumerError`, the page of the web router has the same form as an error page. Its title is `202 Accepted`, and its text is `The change is stored. A later step failed.` The page does not show the ULID of the aggregate. `TITLES` in `src/http/router.js` has the entry `202: 'Accepted'` for this page.
- **D-43** `toProblem()`, `notFound()`, and `problem()` are in `src/http/router.js`. The kit has no file `src/http/problem.js`. One shared function, `describeError()`, gives the status of each error for the problem response and for the error page. `toProblem()` and `toErrorPage()` handle a `ConsumerError` before `describeError()`, and its response gets status 202 (D-44). **(detail)** The status of each error:

  | Error                                                  | Status | `code`                  |
  | ------------------------------------------------------ | ------ | ----------------------- |
  | `ConsumerError`                                        | 202    | No member `code` (D-44) |
  | `ZodError`, or a body that is not JSON                 | 400    | `VALIDATION`            |
  | `UNAUTHENTICATED` (T-03)                               | 401    | `UNAUTHENTICATED`       |
  | `INVALID_CREDENTIALS` (T-03)                           | 401    | `INVALID_CREDENTIALS`   |
  | `NOT_FOUND`, `INVALID_ULID`, `AGGREGATE_TYPE_MISMATCH` | 404    | `NOT_FOUND`             |
  | `DOMAIN_RULE`                                          | 409    | `DOMAIN_RULE`           |
  | `ConcurrencyError`                                     | 409    | `CONCURRENCY`           |
  | `PAYLOAD_TOO_LARGE`                                    | 413    | `PAYLOAD_TOO_LARGE`     |
  | Each other error, also `ZegError`                      | 500    | `INTERNAL`              |

  The API router and the web router use the same table. In the first column, each name in capital letters is an error code: the value of the property `code` of the error. `NOT_FOUND` and `DOMAIN_RULE` are the error codes of the kit, on a plain Error (D-41). `INVALID_ULID`, `AGGREGATE_TYPE_MISMATCH`, and `PAYLOAD_TOO_LARGE` are error codes of durable-events. The third column gives the member `code` of the problem response. The member `code` and the error code are different values. For example, the error code `INVALID_ULID` gives the member `code` `NOT_FOUND`. The response for a `ConsumerError` is not a problem response. The API router returns the body `{ ulid }` (D-44).

  `describeError()` gives the status, the `code`, and the `detail` of each error of the table, except a `ConsumerError`. `toProblem()` makes the problem response from these values, and `toErrorPage()` makes the error page. For the two error codes of the kit and the two error codes of the project, `detail` is the text of the error (D-41, T-03). For each other error, `detail` is a fixed text. Thus for status 500, `detail` does not contain the text of the error. For status 500, `describeError()` writes the fields `name`, `message`, `code`, `stack`, and `cause` of the error to the log (D-72).

- **D-44** A controller calls `command()` and catches no error. After a `ConsumerError`, the function in the option `catch` of the router returns a response with status 202. It also writes `error.toJSON()` to the log (D-72). `toProblem()` returns JSON with the body `{ ulid: error.aggregateUlid }`. `toErrorPage()` returns an HTML page with status 202 (D-42).

  **(detail)** After a `ConsumerError` from `save()`, the event store contains the events. Thus the response is not a problem response, and nothing runs the command again. The next `save()` of the aggregate or the cron trigger (D-79) delivers the events to the consumers again (fact 17). A `ConsumerError` has the property `aggregateUlid` (fact 32). These rules and limits apply:
  - The body of the 202 response of an API route is always `{ ulid }`. If the 201 body of a create route of a project has more fields, the 202 body does not have these fields.
  - After a response with status 202, the end user must not send the request again (D-36).
  - The router gives status 202 to each `ConsumerError`, from each source. `replay()` and the method `redeliver()` of an aggregate class also throw a `ConsumerError` (fact 32). If a controller of a project calls one of them, the controller catches the `ConsumerError` and returns its own response. `README.md` gives this rule for an admin call in a controller. The router gets no second branch for this case.
  - A controller of a route for end users does not catch a `ConsumerError`.
  - The kit has no web route for a write. Thus only a test of `toErrorPage()` uses the page with status 202 (D-86). The project has web routes for a write (T-01). The cron test gets the page with status 202 from `POST /signup`.

- **D-45** The example has four API routes: register a user, change the email address, get one user, and list users. It also has one web route: an HTML page with the email address of one user. Each error of the web route gets an error page (D-42). **(detail)** The paths, the input, and the status codes:

  | Route | Input | Message | Success |
  | --- | --- | --- | --- |
  | `POST /api/users` | body `{ email }` | `RegisterUser` | 201 `{ ulid }` |
  | `PUT /api/users/:ulid/email` | path `ulid`, body `{ email }` | `ChangeUserEmail` | 204 |
  | `GET /api/users/:ulid` | path `ulid` | `GetUser` | 200 `{ ulid, email }` |
  | `GET /api/users` | query `limit`, `after` | `ListUsers` | 200 `{ users, next }` |
  | `GET /users/:ulid` | path `ulid` | `GetUser` | 200, an HTML page with the email address |

  A file in `public/` comes before the Worker (D-78). Thus a web route cannot use the path of a file in `public/`, for example `/`.

  The project removed these routes. It keeps the user aggregate for the accounts (T-05).

- **D-46** A lookup by a field is a list query with the field in the query string, because a path contains only ULIDs (D-35). An example is `GET /api/users?email=...` with the query `ListUsersByEmail` (D-50). If no row matches, the query returns an empty list, and the response gets status 200. If two list queries use one path, the controller selects the query from the validated query string.

  **(detail)** A list query returns the rows in ULID order. `limit` is 20 by default and 100 at most. `after` is the ULID of the last row of the earlier page. `next` is the ULID of the last row, or `null` on the last page. The controller validates `limit` and `after`, and it gives the default of `limit` (D-30).

- **D-47** Each controller is in `src/http/controllers/`: the API controllers in `api/`, and the web controllers in `web/`. The name of a controller is the name of its message in lower camel case, and `Controller`, for example `registerUserController`. The same rule applies to the API controllers and to the web controllers. The folder shows the kind. **(detail)** `src/http/routes/api.js` contains the list of all API routes, and `src/http/routes/web.js` contains the list of all web routes (D-40). Each of these files gives the name and the path of a route with `named()` of `src/lib/routes.js` (D-141). The controllers of one aggregate type and one kind are in one file, for example `src/http/controllers/api/users.js` and `src/http/controllers/web/users.js` for the user. If two routes of one list can match the same path, the route with the fixed path comes first in the list. The reason: itty-router calls the first route that matches and returns a response (itty-router `Router.mjs`).
- **D-48** The kit has no helpers for the controllers, and no file `src/lib/request.js`. A controller does these steps in this order:
  1. If the path has a ULID, the controller uses `request.params.ulid`. The controller does not validate this value (D-35).
  2. If the route has a body, an inline `z.object()` validates it: `z.object({ ... }).parse(await request.json().catch(() => null))` (D-30, D-37). If the route has a query string, an inline `z.object()` validates it with `.parse(request.query)` (D-30). A web controller validates a form with `request.formData()` (D-136).
  3. The controller makes the message with `new` (D-33).
  4. For a write, the controller calls `command()`. For a read, the controller calls `query()`. The controller catches no error. The function in the option `catch` of the router changes each error into a response (D-40, D-44).
  5. The controller returns the response. An API controller returns JSON. A web controller gives the data of the page to a page view of `src/views/pages/`, and returns the page with `htmlPage()` of `src/lib/html.js` (D-128, D-140). After a change, a web controller returns `redirect()` of `src/lib/routes.js` (D-136, D-141).

  **(detail)** A controller writes `request.params.ulid` inline in the message, with no local constant. A write controller returns one fixed status, for example 201, 204, or 303 (D-34, D-49, D-136). A view makes the page with the tag `html`. The tag escapes each value in the page (D-140). Thus a value cannot add HTML to the page (D-128).

  A controller file can have a local function that is not an export. An example is `ifMatchVersion()` of the recipe "guard against lost updates" (D-112). A local function does not call `command()` or `query()`. Only a controller function with `export` in its declaration calls them, and its name ends in `Controller` (D-47, D-135). A controller does not call a second controller (D-135).

- **D-49** A write route that makes no new aggregate returns status 204 without a body. These are a `PUT` route, a `POST` route for an action, and a `DELETE` route. After a `ConsumerError`, the response of such a route gets status 202 with the body `{ ulid }`. **(detail)** The reason: the router makes the 202 response of each route from the error (D-44). The controller of such a route always returns status 204 (D-45, D-48). A web route for a write returns status 303 (D-136). After a `ConsumerError`, a web route returns an HTML page with status 202 (D-44).
- **D-128** The HTML pages of the Worker use the tag `html` of the kit, in `src/lib/html.js`. The kit uses no template engine and no escape library. `htmlPage()` sets two headers on each HTML page and each error page of the Worker: `content-security-policy: default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`, and `x-content-type-options: nosniff`. **(detail)** The exports of `src/lib/html.js` are `html`, `raw()`, and `htmlPage()`:
  - `html` is the tag of a template literal. It changes the characters `&`, `<`, `>`, `"`, and `'` of each value into HTML entities. It does not escape the result of a second `html` template or of `raw()`. It joins the items of an array. It gives no text for the values `null`, `undefined`, and `false`.
  - `raw()` marks a string as HTML. It is only for HTML that the code makes, never for a value of an end user.
  - `htmlPage(page, status)` returns the response with the page, the status, and the two headers. It does not make the document. The layout `appLayout()` makes the document (D-140). If `page` is a plain string, `htmlPage()` escapes it. Thus a template without the tag shows its markup as text, and it adds no HTML to the page.

  Some places in a page are not safe with the tag. Thus these rules apply:
  - A value in an attribute is always inside quotes.
  - A value of an end user is never in a `script` element, a `style` element, a comment, a tag name, or an attribute name.
  - `html` is only the tag of a template literal. The code does not call it as a function.
  - zod validates a URL value. The tag does not examine the scheme of a URL, for example `javascript:`.
  - CSS and scripts are in files in `public/`. The policy blocks each inline `script` element, each `style` element, each `style` attribute, and each file from another origin. To permit more sources, a project changes the constant of the headers in `src/lib/html.js`.

  The JSON responses and the static assets do not get these two headers. The kit has no file `public/_headers` (D-78). Prettier formats a template with the tag `html` as HTML (fact 34). The kit accepts this layout. Thus a test does not compare markup across two lines. No test in a browser ran. The result of the policy comes from the rules of the header.

- **D-135** A controller calls `command()` or `query()`, not both. The reason: a read model can contain old data (D-24). If a controller does a check of a read model before a command, two requests at the same time can both pass this check. Thus the aggregate contains each rule that must always be true (D-52). The client does each check that only helps the end user, for example a check of a used email address. The client sends a read request before the write request.

  ESLint finds these forms in a controller (D-26, D-47, D-48):
  - a function that calls `command()` and `query()`
  - a call of a second controller: a function with a name that ends in `Controller`
  - a call of `command()` or `query()` outside a controller function with `export` in its declaration. The name of such a function ends in `Controller`. A class, a default export, and an exported value that is not a function, for example an object, are not controller functions.
  - a new name for `command` or `query` in the import, also the name of the other function, for example `query as command`
  - a controller with more than one parameter, or with a rest parameter.

  One authentication guard does the authentication. It runs in the option `before` of the API router and of the web router. It refuses each request by default, and it has a list of the public routes. It can read `env`, for example a secret. It can also read a session store in KV, D1, or a Durable Object, and it can call `fetch()`. For a store with one instance for each key, the guard gets the key from the request (D-137, D-139). It does not call `command()` or `query()`, and it uses no read-model binding (D-25, D-129).

  The authentication guard puts the ID of the end user on the request. The controller puts this ID into the message (D-114). A file in `public/` comes before the Worker (D-78). The authentication guard does not examine a request for such a file. Thus a project puts no private file in `public/`.

  The file of the authentication guard is `src/http/guards/authentication.js`, and its function is `authenticationGuard()`. Each other access check is a function in the same folder, for example the check of the admin role. The check of the admin role runs in the option `before`, after the authentication guard. On an admin route, it refuses an end user that is not an admin. It throws an Error with a new error code, for example `FORBIDDEN` with status 403 (D-41, D-43).

  The kit has no authentication guard, and `LAYERS` has no row for it (D-05). `AGENTS.md` gives the row. The files `src/http/guards/*.js` can import `env` from `cloudflare:workers`, the stub helpers of `#/lib/durableObjects.js` (D-139), and the URL helpers of `#/lib/routes.js` (D-141). A project that adds the authentication guard also adds this row. It also adds `'#/http/guards/*.js'` to the imports of the row `router`. The project has the authentication guard and the row (T-02).

  In the option `before`, `request.params` is empty. Thus the list of the public routes uses the method and the path of the request. If the path of a public route has no parameter, the list gets this path with `route()`, for example `route('sessions.store')`. The function `authenticationGuard()` makes this list, because `route()` throws an error at the start of a module (D-141). If the project has a session cookie, the authentication guard first examines the header `Origin` (D-136). For a request that is not authenticated, the authentication guard throws an Error with a new error code. The project adds this error code with the steps of `AGENTS.md` (D-41, D-43).

  The test file of the authentication guard is `test/http/guards/authentication.test.js`. It sends three requests with `exports.default.fetch()`: a request to a public route, a request without authentication, and an authenticated request. Each route test of a route that is not public sends an authenticated request (D-86).

  In the kit, "middleware" means only a Zeg middleware function (D-70). `LAYERS` has no row for the admin controllers. The section "Admin calls" of `README.md` gives a row for the file `src/http/controllers/api/admin.js` (D-129).

  **(detail)** An example of the new error code is `UNAUTHENTICATED` with status 401. RFC 9110 requires the header `WWW-Authenticate` in a 401 response. The itty-router docs use the word "middleware" for a function in `before`, and they give it the prefix `with`, for example `withAuthenticatedUser`.

- **D-136** A web page uses HTML forms and no script. A form uses the method `POST`. After a change, a web route returns status 303 with the header `Location`. Then the browser gets the next page with the method `GET`. `redirect()` makes this response from the name of the next route, not from a URL (D-141). For a web route, the rule of status 303 replaces status 201 of D-34 and status 204 of D-49. The API routes keep the status codes of D-34 and D-49. The kit has no form route.

  For a body that is not a form, the path of the zod issue is empty. Then the error page of status 400 gives only the message.

  A form of another origin can also send a request to a route, for example JSON text to an API route. The browser can add the session cookie of the end user to such a request. If a project has a session cookie, the cookie has the attribute `SameSite=Lax`. Then the browser does not send the cookie with a `POST` request from another site. But it sends the cookie with a request from a different subdomain of the same site. The kit has no session cookie and no authentication guard (D-05).

  The authentication guard of a project with a session cookie also refuses these requests (D-135). For each request with a method other than `GET` and `HEAD`, the guard compares the header `Origin` with the origin of `request.url`. This includes the requests under `/api` and the requests for the public routes, for example a log-in form. A browser always sends this header with such a request. Thus a request without the header passes, for example from curl. A project with a browser client on another origin must change this rule.

  **(detail)** These rules apply:
  - A web controller validates a form with an inline `z.object()`: `z.object({ ... }).parse(await request.formData().then((form) => Object.fromEntries(form)).catch(() => null))`. A body that is not a form becomes `null`. Then zod refuses it, and the response gets status 400 (D-37).
  - `redirect(name, params, query, headers)` of `src/lib/routes.js` returns the response with status 303 (D-141). `headers` contains more headers, for example `Set-Cookie`.
  - An HTML form cannot send the methods `PUT` and `DELETE`. Thus each web route for a change uses `POST` and a path for its action, for example `POST /users/:ulid/email`.
  - After a change, a web route returns a page with status 200 only if the page shows a value one time. An example is a new token. Such a page has the header `cache-control: no-store`.
  - The attributes of an input, for example `required` and `maxlength`, let the browser examine a value before it sends the form. The controller examines each value again (D-30).
  - The error page of status 400 gives each field that is not valid, with the message of zod (D-140).
  - A web route test for a change gives the option `redirect: 'manual'` to `exports.default.fetch()`. Then the test reads the status 303 and the header `location` (D-86).

- **D-140** The HTML of the pages is in `src/views/`, not in the controllers and not in the router. `src/views/layouts/` contains the layouts. `src/views/pages/` contains one page view for each page. `src/views/partials/` contains the parts of the pages. A web controller gives the data to a page view, and it returns the page with `htmlPage()`. An example is `htmlPage(userPage({ email }))`. **(detail)** These rules apply:
  - A view is a function. It gets all data in one object argument, and it returns the result of the tag `html`, or `false` for no HTML (D-128). A layout gets the content as a second argument.
  - The layout `appLayout({ title }, content)` of `src/views/layouts/app.js` makes the full HTML document: the element `head`, and the content in the element `main`. A project adds its header, its links, its style sheet, and its icon to the layout.
  - `htmlPage(page, status = 200)` returns the response with the headers of D-128. It does not make the document. If `page` is a plain string, `htmlPage()` escapes it.
  - The router returns each error page with the page view `errorPage()` (D-42). The partial `fieldErrors()` gives the fields that are not valid (D-136).
  - A page view has the name of the page and `Page`, for example `userPage` in `src/views/pages/user.js`. A layout has the name of the layout and `Layout`, for example `appLayout`. A partial has a noun, for example `fieldErrors` in `src/views/partials/fieldErrors.js`.
  - A part that only one page uses stays in its page view. A part that more than one page can use goes into a partial.
  - A web controller and the router make no HTML. They import a page view, and `htmlPage()` of `src/lib/html.js`. A web controller also imports `redirect()` of `src/lib/routes.js` (D-141).
  - The owner approved the constant `NO_HTML_SYNTAX` in `eslint.config.js`. It finds an import of `html` or `raw` from `#/lib/html.js`, and a namespace import of this file. `CONTROLLER_SYNTAX` contains it, and the row `router` uses it. ESLint does not find HTML in a plain string. This part stays a written rule.
  - The owner approved these changes of the layer rules (D-129):
    - the new row `view` for `src/views/*/*.js`
    - the import of `#/views/pages/*.js` in the rows `controller` and `router`.
  - A view imports only `#/lib/html.js`, `#/lib/routes.js`, and other views (D-141). Thus a view does not dispatch, uses no binding, and gets all data from its caller. A controller and the router import no layout and no partial.
  - A view file is one level below `src/views/`. A file directly in `src/views/`, or in a subfolder of a folder of `src/views/`, is in no row.
  - The self-test files are `test/lint-fixtures/src/views/pages/selfTest.js`, `test/lint-fixtures/src/views/Orphan.js`, and `test/lint-fixtures/src/views/pages/sub/Nested.js`. The self-test file of the web controllers has the three forbidden imports of `NO_HTML_SYNTAX`, and forbidden imports of the layout and of a partial. The self-test files of the API controllers and of the router each have a forbidden import of `html`. The self-test file of the router also has a forbidden import of the layout.
  - The test of the layout is `test/views/layouts/app.test.js`. The route tests and the tests of `toErrorPage()` examine the pages and the partials (D-86).

- **D-141** Each route has one name, for example `users.show`. One call in a routes file declares a route: the method, the name, the path, and the controller. An example is `router.get(named('users.show', '/users/:ulid'), getUserController)`. The other files of `src/` use the name. Thus the code of `src/` contains the path of each route only one time.

  The URL helpers of `src/lib/routes.js` are:
  - `named(name, path)` gives a name to the path of a route, and returns the path for the router. ESLint refuses each other form of a path in the two routes files.
  - `route(name, params, query)` returns the URL of a route. For example, `route('users.show', { ulid })` gives `/users/<ULID>`. `params` contains the values of the path. `query` contains the fields of the query string.
  - `redirect(name, params, query, headers)` returns a redirect to a route (D-136). Its first argument is the name of a route, not a URL.

  `route()` throws an error for each of these mistakes:
  - No route has the name.
  - A parameter of the path is missing.
  - A field of `params` is not in the path.
  - A value of `query` is not a string, a number, or a boolean. Examples are `null` and `undefined`.

  The owner selected this form in round 28. Before, the table `ROUTES` of `src/lib/routes.js` gave the path of each route. Thus each route was in two files. The owner did not select a table of the routes in each routes file. With such a table, the type check finds a wrong name. With `named()`, a route gets its name when the code runs. Thus the type check does not find a wrong name.

  The owner approved these changes of the layer rules (D-129):
  - the import of `#/lib/routes.js` in the rows `API routes`, `web routes`, and `view`
  - the constant `ROUTES_SYNTAX` for the rows `API routes` and `web routes`. In round 28, `named()` replaced `routePath()` in this constant
  - the import of `#/lib/routes.js` in the row that `AGENTS.md` gives for the authentication guard (D-135).

  **(detail)** These rules apply:
  - A name has the form of a route name in Laravel: the noun of the path, a dot, and the action. The action is `index` for a list, `show` for one item, `store` for a create, and `destroy` for an erasure. For each other route, the action is the last part of the path, for example `api.users.email`.
  - The name of an API route starts with `api.`. Its path in the call of `named()` has no `/api`, because the API router has the base path `/api` (D-40). `route()` adds `/api` to the URL.
  - Two routes with the same path have two names, for example `api.users.store` and `api.users.index`. If two routes get the same name, `named()` throws an error, and the Worker does not start. Thus the tests find this mistake.
  - In `vite dev`, `named()` does not throw this error. The reason: after a change of a routes file, `src/lib/routes.js` keeps the names of the earlier run (fact 36). The name then gets the path of the last call. An old name stays until the dev server starts again.
  - The routes get their names when `src/http/router.js` runs. The controllers, the views, and the authentication guard run before it, because it imports them. Thus only a function calls `route()` and `redirect()`. A call at the start of such a module throws an error, and the Worker does not start.
  - The URL of `route()` has no origin. `route()` encodes each value. An empty value of `params` is also a missing parameter.
  - `route()` knows only the pattern `:name` of itty-router. It does not know the patterns `:name?`, `:name+`, and `*`. A path of the kit contains only ULIDs (D-35).
  - An error of `route()` has no error code. Thus the response gets status 500, and the router writes the error to the log (D-43, D-72). The route test of a page or of a redirect finds a wrong name (D-86).
  - No tool finds the URL of a route as text in a view, for example `href="/users"`. The reason: a URL can also be the path of a file in `public/`, for example `/`. Thus this part stays a written rule.
  - For a redirect to a URL that is not a route, a controller makes the response with `new Response()`, status 303, and the header `location`. Examples are a file of `public/` and a page of another site. The reason: `Response.redirect()` throws an error for a URL without an origin, for example `/` (fact 37).
  - A route test writes each path as text. Thus it finds a wrong path in a routes file (D-86).
  - A helper file imports no other file of `src/` (D-129). Thus `redirect()` is in the same file as `route()`, not in `src/lib/html.js`.
  - The kit has no link, no form, and no redirect. Thus no other file of `src/` calls `route()` or `redirect()` now. `test/lib/routes.test.js` does the tests of these functions. It gives names to its own paths. Thus it does not use the example, and the recipe "remove the example" keeps it.

## Aggregates, events, and the event store

- **D-50** **(detail)** The names:

  | Item | Form | Example |
  | --- | --- | --- |
  | Command | Imperative verb and noun | `RegisterUser`, `ChangeUserEmail` |
  | Query | `Get` or `List` and a noun | `GetUser`, `ListUsers` |
  | Event | Noun and past tense | `UserRegistered`, `UserEmailChanged` |
  | Aggregate | Noun and `AggregateRoot` | `UserAggregateRoot` |
  | Projection | Noun and `Projection`, in `src/consumers/projections/` | `UsersProjection.js` |
  | Reactor | Noun and `Reactor`, in `src/consumers/reactors/` | `WelcomeEmailReactor.js` |
  | Read-model class | Plural noun and `ReadModel` | `UsersReadModel` |
  | Controller | Message name and `Controller`, in lower camel case | `registerUserController`, `getUserController` |
  | Route name | Noun of the path, a dot, and the action. For an API route, first `api.` (D-141) | `users.show`, `api.users.store` |

  A consumer file name has no number. The folder of a consumer sets its order (D-124). An event class name and an aggregate class name are stored data. To rename one of them, add the old name to `static formerNames`.

- **D-51** **(detail)** Events are plain classes without zod. durable-events does not run the constructor of a stored event. Thus a check in the constructor does not run when an aggregate loads. The fields of an event have only JSON values, and no field has the name `meta` or `constructor` (durable-events README, section Events).
- **D-52** An aggregate method returns the aggregate. The command handler calls the method and `save()` in one chain (D-138). **(detail)** The example aggregate `UserAggregateRoot` has these rules:
  - `register(email)` throws an Error with the code `DOMAIN_RULE` if the aggregate has a `UserRegistered` event already (D-41). The create flow does not get this error, because `start()` returns an aggregate without events.
  - `changeEmail(email)` throws an Error with the code `NOT_FOUND` if the user does not exist (D-41). The getter `version` of `AggregateRoot` is 0 if the event store has no events for the ULID.
  - If the email address is the same, `changeEmail()` returns the aggregate at once and records nothing. Then `save()` stores no event, and the consumers do not run. Thus a repeated `PUT` request gives the same result.
- **D-53** The example does not make email addresses unique across users. `README.md` states this limit. **(detail)** A unique value across aggregates needs a separate reservation step. `README.md` names this pattern. A store can keep the reservations (D-137). The project makes each email address unique with a reservation in the store `AuthStore` (T-02).
- **D-54** The Worker exports the `EventStore` class of durable-events. The kit has no subclass of `EventStore`. **(detail)** The reason: a table or a method of a subclass can break the library (facts 6 and 7).
- **D-55** `AGENTS.md` says: select the instances before production, because the library does not move stored events. `README.md` links to this rule (D-04). **(detail)** All aggregates use the default event store instance `'global'`. The kit sets no `jurisdiction` and no `locationHint`.
- **D-134** An aggregate is synchronous, and it does no input and no output. It decides only from its events and from the arguments of its method. The command handler gives these arguments (D-22). The command handler uses no read-model binding (D-129), and a controller calls only one of `command()` and `query()` (D-135). Thus the code of the kit gives no value of a read model to an aggregate (D-21, D-23).

  **(detail)** ESLint finds these forms in `src/aggregates/`: an async function, `await`, a call of `then()`, `catch()`, or `finally()`, and a call of `this.save()` (D-52). It also finds the globals `fetch`, `Promise`, `WebSocket`, `caches`, `setTimeout`, and `setInterval`. An aggregate imports only events and `AggregateRoot` of durable-events (D-129).

- **D-138** Each method that a command handler calls returns the aggregate. Thus the handler calls the method and `save()` in one chain. For a new aggregate, the chain starts with `start()`: `await UserAggregateRoot.start(userUlid).register(email).save();`. For a stored aggregate, the handler loads the aggregate in a separate statement: `const user = await UserAggregateRoot.load(userUlid);`. Then it calls `await user.changeEmail(email).save();`. This rule replaces the rule of D-52 that a method returns nothing and that `save()` is a separate statement. **(detail)** These rules apply:
  - The types of durable-events permit the chain. `start()` returns the aggregate, `recordThat()` returns `this`, and `save()` returns a promise of the aggregate. `load()` returns a promise of the aggregate. Thus the handler waits for `load()` before the chain.
  - A method that makes a change returns `this.recordThat(...)`. A method that makes no change returns `this` at once, and it records nothing (D-52).
  - Each of these methods has the JSDoc `@returns {this}`. If a method returns nothing, `tsc` refuses the call of `save()` on its result (D-80). The ESLint rule `consistent-return` refuses a method that returns a value in one path and nothing in another path (D-83). Thus no new layer rule is necessary.
  - A chain contains one method of the aggregate and then `save()`, because a command handler calls one method (D-22). ESLint does not find a chain with two methods.
  - An aggregate test makes sure that each method returns the aggregate, for example `expect(user.register(email)).toBe(user)` (D-86).

## Consumers

- **D-56** **(detail)** `UsersProjection` writes each user event to `UsersReadModel`. Each write has a version guard. Thus an event that comes again, or an older event, changes nothing.
- **D-57** `WelcomeEmailReactor` dispatches `SendWelcomeEmail` for each `UserRegistered`. It has `static replay = false`. It gives `event.meta.eventUlid` as the idempotency key in the message.
- **D-58** `SendWelcomeEmailHandler` only writes a log line, because the kit has no email service. It is the handler for an outside effect of D-22. Thus it uses no aggregate.
- **D-59** The test `test/consumers/reactors.test.js` finds a reactor that imports a background command (D-88). **(detail)** A consumer waits for each command that it dispatches. A consumer never dispatches a background command (D-71), because the delivery must know if the command failed. If a follow-up command saves an aggregate, the reactor and the handler obey the durable-events README, section "A reactor that makes a new aggregate". The recipe file `docs/recipes/add-a-consumer.md` gives these rules (D-112).

## Read models

- **D-60** Each read model has its own read-model class. The class is a SQLite Durable Object. The example has one read-model class: `UsersReadModel`.
- **D-61** `wrangler.jsonc` declares the Durable Object classes with the field `exports`, because the test deploy (D-92) passed with this field (fact 25). The fallback was the field `migrations` with `new_sqlite_classes` (fact 11). **(detail)** The bindings are `EVENT_STORE` for `EventStore` and `USERS_READ_MODEL` for `UsersReadModel`. Each read-model class is a named export of its file. The Worker entry exports each Durable Object class by name, because the field `class_name` of a binding names an export of the Worker (fact 27). D-126 gives the place of these exports in the Worker entry.
- **D-62** Each read-model class uses one named instance. **(detail)** The name is `'global'`. A project can also have a read model with one instance for each key. Then the table `NAMES` of `src/lib/durableObjects.js` has an entry for this read model (D-139). The Worker gets a new stub for each call, with `readModel()` of `src/lib/durableObjects.js`, for example `readModel(env.USERS_READ_MODEL)` (D-139). The reason: a stub keeps the error of a failed start (fact 13).
- **D-63** The constructor of a read-model class calls `runMigrations()`. The arguments are `ctx.storage` and the object literal of the migrations (D-64). **(detail)** The call is inside `ctx.blockConcurrencyWhile()`. The constructor does not catch an error from `runMigrations()`. Both rules come from the durable-migrations README.
- **D-64** The migrations of a read-model class are one object literal in the call of `runMigrations()`, in the constructor of the class. An example is the constructor of `UsersReadModel` in `src/read-models/UsersReadModel.js`. The kit has no file `<Class>.migrations.js`. The read-model test has the constant `migrationNames`. The test compares the names in the table `_migrations` with this constant (D-86).

  **(detail)** The object keys are descriptive snake_case names, for example `create_users`. `AGENTS.md` gives all rules of the section Rules of the durable-migrations README. The kit differs from this README in one point. The README keeps the migrations in a file `migrations.js`, and its rule 4 says: "Import the list by its name." The kit has no import of the list. The other parts of rule 4 apply to the object literal: one object literal, no spread syntax, no `Object.assign()`, and no sorted object keys (D-83).

  The class file does not start with `// @ts-check`, because `jsconfig.json` sets `checkJs` to `true` (D-80). Thus `tsc` finds two migrations with the same name (error TS1117). The ESLint rule `no-dupe-keys` also finds them (D-83).

  A test cannot import the migrations of the constructor. Thus the read-model test has the name of each migration in `migrationNames`, in the order of the migrations. This test also finds a changed order. For the test on an instance with the old schema, the recipe "add a migration" adds the constant `deployedMigrations` to the test file. This constant contains a copy of each deployed migration. Then the SQL of a deployed migration is in two places, and the copy can differ from the SQL in the constructor. The test of the names finds a different name, but not a different SQL text.

- **D-65** **(detail)** A read-model class has RPC methods for the projections and RPC methods for the query handlers. Each method returns plain JSON values.
- **D-66** **(detail)** Each RPC method of a read-model class has a JSDoc `@param` and `@returns`. Thus the callers get the types (D-80). A JSDoc `@type` cast gives the type of the rows of `sql.exec()`.
- **D-137** A store is a SQLite Durable Object class in `src/stores/`. It keeps data that must not be in an event, for example password hashes. The kit has no store. The project has one store: `AuthStore` (T-02).

  A store can keep personal data of an end user, for example the email address and the password hash. If a project erases the personal data of an end user, it also deletes the data of this end user in each store (D-73).

  A store can have one instance for each key. D-139 gives the rules for a key. These rules apply only to a store:
  - Each command message that uses the store contains the key. An authentication guard gets the key from the request (D-135).
  - If the store keeps personal data, its key is the ULID of the aggregate, or the state of the aggregate contains each part of the key. The reason: the command handler that deletes the data must find the instance. This handler can load the aggregate. Thus it can get the key from the state of the aggregate, not from the message.
  - A project selects the key of a store before the first deploy of the store to production.
  - A project does not add or change the entry of a store that has data in production. `replay()` cannot fill a store, because its data is not in an event. The old data stays in the old instance, and the new instances are empty.

  **(detail)** These rules apply:
  - The event store cannot do the work of a store, for four reasons:
    - A hash is a secret, and an event is permanent. Each consumer and each replay gets the event. A new hash algorithm cannot change an old event. The durable-events README forbids secrets in an event.
    - A table of a store makes a value unique across the aggregates with one insert. This insert is a reservation (D-53).
    - A change of a store has an effect at once. A read model can have old data (D-24).
    - An event for each frequent change, for example each log-in, makes an aggregate large. `load()` applies all events of an aggregate, and durable-events has no snapshots.
  - A store obeys the rules of a read-model class (D-60 to D-66). durable-migrations runs its migrations (D-63, D-64).
  - The class name of a store does not end in `ReadModel`. Thus ESLint does not use the rules of a read-model binding for its binding (D-129).
  - Only the command handlers use the binding of a store. A command handler gets the stub with `store()` of `src/lib/durableObjects.js` (D-139). There are two exceptions. If a project adds an authentication guard, the guard can also read a store (D-135). The table `NAMES` of `src/lib/durableObjects.js` uses the binding of a store with one instance for each key (D-139).
  - A controller does not use `env` (D-26). Thus each change of a store is a command. A command handler that changes only a store uses no aggregate (D-22).
  - The test of a store is `test/stores/<Class>.test.js`. It uses the method of a read-model test (D-86).
  - The owner approved these changes of the layer rules (D-129):
    - the row `store` for `src/stores/*.js`, with the syntax rules of a read-model class
    - the import of `#/stores/*.js` in the row `Worker entry`.
  - The self-test file of the row `store` is `test/lint-fixtures/src/stores/SelfTestStore.js`.

- **D-139** The query handlers, the projections, and the command handlers get each stub with a helper of `src/lib/durableObjects.js`. `readModel(namespace, key)` gets the stub of a read model. `store(namespace, key)` gets the stub of a store (D-137). Both helpers get the name of the instance from one table: `NAMES` in the same file. The array `ENTRIES` contains the entries, and `NAMES` is a `Map` of this array. An entry contains a binding, and a function that makes the name from the key. A binding without an entry has the instance `'global'` (D-62). Examples are `readModel(env.USERS_READ_MODEL).getUser(userUlid)` and `readModel(env.WORKSPACES_READ_MODEL, { ownerUlid })`. In `src/`, only these helpers call `getByName()`.

  In the kit, `ENTRIES` has no entry. It contains two examples as comments. The array has the JSDoc type, not `NAMES`: with a type on the `Map`, `tsc` refuses entries for different classes (fact 41). These rules apply to a key:
  - The second argument of a helper is an object with the key, not a name.
  - If a caller gives a key, but `NAMES` has no entry for the binding, the helper throws an error. If the key is missing or not complete, the helper also throws an error. These errors have no error code. Thus the response gets status 500 (D-43).
  - No part of a name contains `:`. The character `:` joins the parts of a name.
  - `tsc` does not find a wrong key. Thus a test uses the key.
  - Two bindings of one class need two entries, because `NAMES` compares the binding objects (fact 38). `jurisdiction()` returns a new object. Thus `NAMES` has no entry for its result.
  - The value of a key never changes. If this value changes, the old row stays in the old instance.
  - For a read model, each event of the projection and each query message contains the key. If the key is the ULID of the aggregate, the projection uses `event.meta.aggregateUlid`.
  - A new or changed entry of a read model moves the data to new instances. An agent asks the person first, and a person runs `replay()` to fill the new instances (D-04, D-73, D-91).
  - The old instance of a read model keeps its data, and `readModel()` does not find this data. If the old data is personal, the project does not add or change an entry. It makes a new read-model class with a new binding, an entry, and a new projection. After `replay()`, the query handlers use the new read model. Then the project removes the old class and its projection. In `exports`, the old class gets the state `deleted`. Then Cloudflare deletes the data of all its instances (D-61, fact 40).

  D-137 gives the rules that apply only to a store. **(detail)** These rules also apply:
  - Each call of a helper gets a new stub, because a stub keeps the error of a failed start (D-62, fact 13).
  - The two helpers have the same code. The two names show the kind of the binding in the code.
  - The JSDoc template of the helpers keeps the types of the RPC methods. Thus `tsc` finds a wrong method name or a wrong field of an argument (D-80).
  - The kit file does not import `env`, because ESLint refuses an import without a use. A project adds this import with its first entry.
  - The recipe file `docs/recipes/add-a-read-model-class.md` shows an entry, a name with two parts, and the tests of a key (D-112).
  - The example keeps the instance `'global'` of `UsersReadModel`, because `ListUsers` reads all users from one instance (D-62).
  - The read-model tests do not use the helpers. Each test gets a new instance with `getByName(ulid())` (D-86).
  - The owner approved these changes of the layer rules (D-129):
    - the selector `getByName` in `SRC_SYNTAX`. It finds a call of `getByName()` in each file of `src/`.
    - the new row `stub helpers` for `src/lib/durableObjects.js`. It removes the selector with `allow`.
    - the entry `ignores` of the row `helper` for `src/lib/durableObjects.js`
    - the import of `#/lib/durableObjects.js` in the rows `query handler`, `projection`, and `command handler`.
    - in revision 15, for the table `NAMES`: the row `stub helpers` permits the import of `env`, and it also removes the selector `readModelBinding` with `allow`. The binding of the event store stays forbidden in this file (D-54).
  - The row example of the authentication guard in `AGENTS.md` also imports `#/lib/durableObjects.js`. Without this import, a guard cannot get the stub of a store (D-135, D-137).
  - The self-test file of the row `stub helpers` is `test/lint-fixtures/src/lib/durableObjects.js`. It has a correct table with a read-model binding and a store binding, and a forbidden use of the binding of the event store. The self-test files of the rows `query handler`, `projection`, `helper`, and `store` each have a forbidden call of `getByName()`. The self-test files of the rows `query handler`, `projection`, and `command handler` each have a forbidden import of another file of `src/lib/`.
  - The selector finds only the usual form `namespace.getByName(name)` (D-84). It does not find `idFromName()` with `get()`.

## Zeg middleware

- **D-70** The kit uses the three middleware functions of the Zeg example Worker (`examples/basic-worker/` of `otar/zeg`), in this order: `logDispatch`, `background`, `traceDispatch`. The kit changes `logDispatch`: it writes each log line as one JSON object (D-77), and it does not write the full error (D-72). **(detail)** `background` also writes each log line as one JSON object (D-77). The files are in `src/middleware/`, outside the glob folders.
- **D-71** **(detail)** `background` runs a command with `static background = true` through `waitUntil()`. The caller does not wait, and nothing runs the command again after an error. The example has no background command. `AGENTS.md` says: use a background command only for work whose loss after an error is acceptable. `AGENTS.md` also says: never use a background command in a consumer (D-59).
- **D-72** `logDispatch` writes one log line for each dispatch with `console.log()`. The log line contains the kind, the key, the duration, and the result. In a request, only the router writes an error to the log: the full error for status 500, and `error.toJSON()` for a `ConsumerError` (D-44). The functions that write it are `toProblem()` and `toErrorPage()` in the option `catch` of the API router and of the web router. A controller writes no error to the log. This rule has three exceptions:
  - The `background` middleware writes the error of a background command, because no caller gets this error (D-71).
  - In the durable-events pattern "A reactor that makes a new aggregate" (D-59), the consumer writes `error.toJSON()`.
  - An admin controller writes the errors of an admin call to the log. For a `ConsumerError`, it writes `error.toJSON()` (D-44, D-73).

  The kit has no file `src/lib/log.js`. Each place that writes a full error to the log uses this expression: `JSON.parse(JSON.stringify(error ?? null, ['name', 'message', 'code', 'stack', 'cause']))`. The kit has three such places:
  - the status 500 branch of `describeError()` in `src/http/router.js`
  - `scheduled()` in `src/index.js`
  - the `background` middleware in `src/middleware/background.js`.

  The owner accepted the limit of this expression. The kit has no `try`/`catch` for it. The expression throws in these cases (fact 33):
  - a circular `cause`
  - a BigInt as the thrown value, or a BigInt in one of the five fields, at each depth of `cause`
  - a thrown Symbol
  - a thrown function
  - a method `toJSON()` that throws, in the thrown value or at each depth of `cause`
  - a method `toJSON()` of the thrown value that returns `undefined`.

  **(detail)** `JSON.stringify()` of an Error gives `{}`. With the list of the five fields, the log line contains these fields of the error and of each `cause`, with no depth limit (fact 33). If the expression throws, the kit writes no log line for the error:
  - In the router, the function in the option `catch` throws. Then the end user gets no response of the kit.
  - In `scheduled()`, the throw stops the loop. Then `scheduled()` does not write the warning of `stats()` (D-79).
  - In the `background` middleware, the background promise rejects.

  A thrown string gives the string. A thrown plain object without these five fields gives `{}`. For a `ConsumerError`, `scheduled()` writes `error.toJSON()`, not the expression. In the `background` middleware, `JSON.stringify()` uses the method `toJSON()` of a `ConsumerError`. Thus this log line does not contain the stack of the `ConsumerError`. The list of the five fields also applies to the result of `toJSON()`. Thus this log line also does not contain the other fields of `toJSON()`, for example `consumer` and `aggregateUlid`. The field `message` of the error names the consumer.

  For a failed dispatch, the field `result` of the log line of `logDispatch` is `'error'`. A separate field `error` contains the field `name`: the property `name` of the error. If the error has a code, `error` also contains the field `code`. For an Error with an error code of the kit, the field `name` is `Error`. Thus the field `code` identifies this error, for example `NOT_FOUND` (D-41). `traceDispatch` makes a span for each dispatch. A span contains data only when a project enables traces (D-77).

## Cloudflare configuration

- **D-74** The kit uses version 1 of `@cloudflare/vite-plugin` and `wrangler.jsonc`. **(detail)** The reason: version 2 is a release candidate, and it reads `cloudflare.config.ts`, a TypeScript file (fact 12).
- **D-75** **(detail)** `compatibility_date` is `2026-11-01`, the newest date that durable-events tested. The kit sets no compatibility flags. The reason: for a `compatibility_date` of `2026-08-04` or later, `nodejs_compat` is on by default (fact 22).
- **D-76** **(detail)** `vite.config.js` sets `build.rolldownOptions.output.keepNames` to `true`. The build does not minify. The reason: durable-events stores class names, and a build without `keepNames` can change them (fact 8).
- **D-77** **(detail)** `wrangler.jsonc` enables observability (logs). Traces stay off. `README.md` shows how to enable traces. Each log line that the kit code writes is one JSON object, with `console.log()`, `console.warn()`, or `console.error()`. The log lines of the libraries stay as the libraries write them. Each log line of the kit code has the field `message`.
- **D-78** The Worker serves static assets from `public/`. The API is under `/api`. The section API of `README.md` is the only table of the routes in the documents. `public/index.html` refers to this section, and it has no table of the routes. The reason: before round 19, the page had a second table of the routes, and no tool compared the two tables. The routes files contain the routes of the code (D-47, D-141).

  **(detail)** `public/` contains one `index.html`. `wrangler.jsonc` sets `assets.run_worker_first` to `["/api/*"]`. It sets no `assets.directory`, because the Vite plugin sets it (fact 14). It sets no `assets.binding`, because no code of the Worker reads the assets. A request outside `/api` that matches no asset goes to the Worker, and the web router handles it. If no web route matches, the response is a 404 error page (D-40). A file in `public/` comes before the Worker. Thus a static asset does not get the two headers of `htmlPage()`. The kit has no file `public/_headers` (D-128). The project has no `public/index.html`. Its `public/` contains `styles.css` and `favicon.svg` (T-01, T-04).

- **D-79** After the recipe "remove the example", step 9 of the recipe "add a consumer" adds the cron trigger and `scheduled()` again. It also adds a cron test. This cron test only calls `scheduled()` and expects no stopped deliveries. **(detail)** A cron trigger calls `scheduled()` every 5 minutes (`*/5 * * * *`). `scheduled()` calls `redeliver({ limit: 50 })`, writes each error to the log, and writes a warning if `stats().stoppedDeliveries` is more than 0. These values come from the cron example of the durable-events README, section Redeliver. The default `limit` of `redeliver()` is 100. `redeliver()` throws a `USAGE` error if there are no consumers (fact 23). Thus a project that removes all consumers also removes the cron trigger and `scheduled()` (D-112).

## Types, lint, and format

- **D-80** The kit uses TypeScript for a type check of its JavaScript. `jsconfig.json` sets `checkJs` to `true` and `strict` to `false`. The script `typecheck` runs `tsc --noEmit -p jsconfig.json`. **(detail)** `compilerOptions.types` is `["vite/client", "@cloudflare/vitest-plugin/types"]`. `include` contains `src`, `test`, and `worker-configuration.d.ts`. `exclude` contains `test/lint-fixtures` (D-129). In each consumer, the method `handle(event)` has the JSDoc type `import('durable-events').Recorded` for `event`. Each consumer class extends `EventConsumer`, and it is the default export of its file (durable-events README, section Consumers, and fact 3).
- **D-81** `worker-configuration.d.ts` comes from `wrangler types`, and it is in the repository. The check script runs `wrangler types --check`. Thus the file must match `wrangler.jsonc`. A local `.dev.vars` or `.env` file can change `worker-configuration.d.ts`. The kit does not add the field `secrets` for this case. `AGENTS.md` and `README.md` refer to the section Secrets of `README.md` (D-93). **(detail)** `.prettierignore` contains `worker-configuration.d.ts`. `wrangler types --check` also compares the workerd version in the header of the file. Thus after a change of `wrangler.jsonc` or an update of `wrangler`, `wrangler types` must run again, for example with `npm run fix` (D-82). Without the field `secrets` in `wrangler.jsonc`, `wrangler types` also reads a local `.dev.vars` file. If this file does not exist, it reads the local `.env` files. If such a file adds names to `worker-configuration.d.ts`, the check script passes locally, but it fails in CI (D-90). A missing export or a syntax error in `src/index.js` also changes `worker-configuration.d.ts`.
- **D-82** The check script `npm run check` runs `tsc --noEmit` and `wrangler types --check` (D-80, D-81). The work of an agent is done only when this script passes. The script `fix` runs `wrangler types`, `eslint --fix --fix-type problem,suggestion,layout .`, and `prettier --write .`, in this order. It does the automatic corrections before the check script. Thus each recipe ends with `npm run fix` and `npm run check`. The script `test:watch` runs `vitest` in watch mode.

  The option `--fix-type` keeps each unused disable comment. Thus `fix` does not delete the disable comment of a self-test file, and ESLint still reports the error (D-129). In `test/lint-fixtures/`, an agent asks the person before it deletes an unused disable comment. In another file of `test/`, an agent or a person deletes it with an edit. Each change of the code of the layer rules needs the approval of the person, except a new error code (D-41, D-129). An approved change also includes the deletion of each self-test line that it permits, with its disable comment.

  **(detail)** The check script also runs ESLint, the format check, the tests, and the build. If ESLint finds an error that it cannot correct, `fix` stops before Prettier. ESLint runs before Prettier, because a correction of ESLint can change the layout.

  In CI or without a terminal, `test:watch` runs the tests one time. It also runs them one time for a coding agent that sets a known variable, for example `CLAUDECODE` or `AI_AGENT`. The package `std-env` gives the list of these variables.

- **D-83** **(detail)** The kit uses ESLint with a flat configuration, and Prettier. The rule `no-dupe-keys` is on. Thus ESLint finds two migrations with the same name (D-64). The rule `sort-keys` is off. The reason: sorted object keys in the object literal of the migrations change the order of the migrations. Then the history check of durable-migrations fails. The rule `curly` is `all`, as in Zeg. Prettier formats a template with the tag `html` as HTML (fact 34). The kit accepts this layout (D-128).
- **D-84** The ESLint rule `no-restricted-syntax` finds six mistakes. Before round 19, only a test or a review found these mistakes:
  - `request.json()` or `req.json()` without `.catch()` directly after it (D-37)
  - a call `z.ulid()` or `z.string().ulid()` without `.uppercase()` directly after it (D-35)
  - an error code that is not an error code of the kit, in the form `Object.assign(new Error('...'), { code: '...' })` (D-41)
  - a subclass of `EventStore` (D-54)
  - a use of `vi.resetModules` or `vitest.resetModules`, also without a call (D-89)
  - a call of `html()` as a function, not as the tag of a template literal (D-128).

  Each selector of the rule finds only the usual form of its mistake. For example, it does not find an error code in a variable. The constant `BASE_SYNTAX` of `eslint.config.js` contains the six selectors. Its third selector contains the list of the error codes of the kit. A project adds each new error code to this list (D-41, D-116).

  The layer rules add more selectors for the files of `src/` (D-129). The self-test file `test/lint-fixtures/test/base.js` has one line for each of the six mistakes. Each block of a layer gives the six selectors again. Thus the self-test file of the controller also contains five of the six mistakes. The self-test file of the Worker entry contains the sixth mistake (D-129).

  **(detail)** The script `lint` runs ESLint with `--max-warnings 0`. Thus one warning makes the check script fail. The ESLint rule `no-restricted-imports` blocks each import from `zod/*`, for example `zod/mini` (D-32). It also blocks each import from `@cloudflare/vitest-pool-workers` and `@cloudflare/vitest-pool-workers/*` (D-16). The constant `BASE_IMPORT_PATTERNS` contains the groups of this rule. Its third group is `['..', '../', '../*', './*/*']`. It blocks each import that starts with `../`, and each import of the form `./folder/file.js`. The message of this group names the import alias (D-127). The rule does not examine a dynamic `import()`, a JSDoc type, or a glob pattern (fact 30). In `src/`, the rule `no-restricted-syntax` forbids a dynamic `import()`, and only the Worker entry uses `import.meta.glob` (D-129). The kit has no ESLint rule for a JSDoc type. The kit uses the ESLint configuration of Zeg without the configurations `zeg/library` and `zeg/markdown`. The reasons: `zeg/library` forbids `console` in `src/`, and `zeg/markdown` needs `@eslint/markdown`.

- **D-129** Each row of the table `LAYERS` in `eslint.config.js` is a layer: a kind of file in `src/`. A row gives the files of the layer and the files of `src/` that the layer can import. It also gives the names that the layer can import from each package. ESLint reports an error for each other import. ESLint also reports an error for a file of `src/` that is in no row, for example `src/services/email.js` or `src/commands/sub/X.js`.

  The person decides each change of the code of the layer rules in `eslint.config.js`:
  - the table `LAYERS`
  - each constant that a row of `LAYERS` uses, for example `CONTROLLER_SYNTAX`
  - each function and each block that makes the layer rules, for example `layerBlock()` and the block `kit/layer/none`.

  A coding agent asks the person before it changes this code. The reason: a list of the forbidden imports does not find a new package, for example an email library in a reactor. A list of the permitted imports finds it. A new error code is the exception, because the steps for a new error code add it to `BASE_SYNTAX` (D-41, D-84). An approved change of this code includes the deletion of each self-test line that the change permits, with its disable comment. D-137, D-139, and D-140 give the changes of the layer rules of revision 11. D-141 gives the changes of revisions 12 and 13. D-139 also gives the change of revision 15.

  ESLint also finds these mistakes in `src/`:
  - an import of a handler. Only Zeg calls a handler (D-25).
  - a read-model binding outside a query handler and a projection (D-21, D-23, D-124). The table `NAMES` of `src/lib/durableObjects.js` is the exception (D-139). A command handler can use each other binding, except the binding of the event store. It can also call `fetch()`.
  - the binding of the event store. Only durable-events uses it (D-54).
  - `env` in a form other than `env.NAME`: `env` as a value, a new name for `env` in the import, and `env[name]` (D-26). The shorthand `{ env }` is also an error. An object key and a name after a dot are not errors, for example `{ env: 'staging' }` and `body.env`. A read-model class is the exception: its constructor gives `env` to `super()`.
  - `env.valueOf()`. This call returns the object with all bindings (D-26).
  - in a read-model class: `env.NAME`, `this.env`, `ctx.exports`, `this.ctx.exports`, and each use of `env` as a value other than the argument of `super()`. A destructuring of `exports` from `ctx` or `this.ctx` is also an error, for example `const { exports } = ctx`. The constructor has the parameters `ctx` and `env`, and the class does not use the object `arguments`. A read-model class keeps only its own read model (D-25).
  - a dynamic `import()`, and `import.meta.glob` outside the Worker entry (D-123).
  - in the Worker entry: each use of the router other than `router.fetch(request)`, and a new name for the router in the import. itty-router gives each argument after the request to each function of the routers (D-26).
  - in the Worker entry: a `fetch()` with a parameter other than `request`, a `scheduled()` with more than one parameter, and the object `arguments`. These rules also apply to a method or a field of a class. The default export has the form `export default { ... }`, without a getter or a setter for `fetch` or `scheduled`. Thus the Worker entry gets no binding from `fetch()` or `scheduled()` (D-26).
  - in a command handler: a second import of an aggregate (D-22).

  A read-model file contains only the read-model class. For other code, use a function in the same file. The selectors of the constructor examine each class of the file. Thus they also find a read-model class that extends an alias of `DurableObject`, a local base class, or no class (D-25). ESLint finds a second class only by the parameters of its constructor. For a second class without a constructor, or with `constructor()`, `constructor(ctx)`, or `constructor(ctx, env)`, this rule stays a written rule.

  ESLint reads the bindings from `durable_objects.bindings` of `wrangler.jsonc`, also from each environment in the field `env` of `wrangler.jsonc`. The binding of a class with a name that ends in `ReadModel` is a read-model binding (D-50). The binding of the class `EventStore` is the binding of the event store.

  ESLint ignores each inline configuration comment in `src/`, for example `/* eslint-disable */`. It reports a warning for each such comment, and this warning makes the script `lint` fail (D-84). Thus a comment cannot stop a rule of this decision. For an exception, the person changes one row of `LAYERS`.

  The self-test files in `test/lint-fixtures/` have the folders of `src/`. Each block of a layer also applies to the same paths in `test/lint-fixtures/`, for example `test/lint-fixtures/src/index.js`. Each line that breaks a rule has a disable comment, and it has only one forbidden name. If a rule does not find such a line, ESLint reports the disable comment as unused, and the script `lint` fails (D-82). A project that adds a row to `LAYERS` also adds a self-test file for the row.

  The self-test file of the Worker entry has no line for the form `export { worker as default }`. The self-test line of the default export stays on `export default new ClassEntry()`.

  The self-test files operate only if ESLint reports each unused disable comment as an error, and if ESLint reads `test/lint-fixtures/`. Thus `AGENTS.md` forbids a change of `linterOptions` and an ignore entry for `test/lint-fixtures/`.

  In a query handler, ESLint does not find a binding that is not a read-model binding. It does not find a projection that writes a second read model, or two calls of `load()` in one command handler. Thus D-22, D-23, and D-124 stay written rules for these forms. It also does not find a reactor that imports a background command. The test `test/consumers/reactors.test.js` finds it (D-59, D-88).

  **(detail)** The selectors of the bindings find only the form `env.NAME`. The selectors of the forms of `env` find the usual form of each other use. Thus a binding can have the same name as a class or a variable.

  The selector of the forms of `env` also finds a parameter or a variable with the name `env`, also in a destructuring, for example `constructor({ appUlid, env })`. Thus a destructuring gives a field with the name `env` a new name, for example `{ env: environment }`. A read-model class reads such a field with a dot, for example `app.env`.

  A small reader in `eslint.config.js` removes a byte order mark, the comments, and the trailing commas of `wrangler.jsonc`. The kit always has a binding of the class `EventStore` (D-61). If the reader finds no such binding, ESLint stops with an error. Thus an error of the reader cannot stop the selector for the binding of the event store.

  The self-test files use the bindings `SELF_TEST_READ_MODEL` and `SELF_TEST_EVENT_STORE`. Thus they do not depend on the bindings of a project. The self-test file of the row `stub helpers` also uses the name `SELF_TEST_STORE` for the binding of a store. No selector finds the binding of a store (D-137). The folder is in `test/`, because the self-test files are tests of the ESLint configuration. Some self-test files import modules that do not exist, on purpose. Thus `jsconfig.json` excludes `test/lint-fixtures/`, and `tsc` does not read it. Vitest runs only the files `*.test.js`, and the build does not read the self-test files. For a file in no row, ESLint reports the error on line 1. Thus line 1 of such a self-test file is the comment `// eslint-disable-line no-restricted-syntax`. If an approved change makes such a file match a row, the change also deletes this comment.

  The self-test files have these limits:
  - They find only a change that makes one of their lines correct. For example, they do not find a new folder in a row if no line imports a file of this folder.
  - They cannot find a change of the option `noInlineConfig`. This option applies only to `src/`, because the self-test files need their disable comments.
  - No self-test file examines the reader of `wrangler.jsonc`.
  - A module has only one default export. Thus the self-test file of the Worker entry has a line for only one form of the default export.

  Each selector finds only the usual form of its mistake (D-84). ESLint examines one file at a time. It does not see a value that comes from another file. It does not find a call of the global `fetch()` outside an aggregate, two `command()` calls in one controller, or a form such as `const ask = query`. It also does not find a form such as `const { ctx: c } = this` in a read-model class. In the Worker entry, it does not examine a function from a variable, for example `{ fetch: handler }`, or another handler such as `queue()`.

## Tests

- **D-85** **(detail)** The tests run in one Vitest project, with `@cloudflare/vitest-plugin`, in workerd. `vitest.config.js` uses `cloudflareTest({ wrangler: { configPath: './wrangler.jsonc' } })`. The tests are in `test/`, with the same folders as `src/`. The folder `test/lint-fixtures/` contains no tests for Vitest. It contains the self-test files of ESLint (D-129). A project keeps at least one test file. The reason: without a test file, `vitest run` exits with code 1, and the check script fails (D-82).
- **D-86** `test/http/router.test.js` calls `toProblem()` with a fake error for each error of the table of D-43. Thus a new error code of a project gets a row in this table and a test (D-41). The test makes sure that each result agrees with D-42, D-43, D-44, and D-72:
  - the status and the `code`
  - for `VALIDATION`, the member `errors`
  - for a `ConsumerError`: status 202, the body `{ ulid }`, and one log line
  - for status 500: one log line, and a `detail` without the text of the error.

  If a route has a path ULID, its tests send an unknown ULID and a ULID that is not valid (D-35). Each of these requests gets status 404. The examples of the kit and of the recipes obey this rule. `test/http/router.test.js` also does a test of `toErrorPage()`, and of the 404 problem response and the 404 error page for a path that no route handles (D-40). The recipe "remove the example" keeps this file.

  **(detail)** Each route has a test of the success. If the route has a body or a query string, it also has a test of the status 400. A project without a cron trigger has no cron test (D-79). The test of each part:

  | Part | Method |
  | --- | --- |
  | Aggregate | `fromHistory()`, then a method, then its return value, `unsavedEvents`, or the code of the error (D-138) |
  | Consumer | `testEvent()`, then `handle()` |
  | Read-model class | A new instance runs all migrations, and each RPC method works. The names in `_migrations` agree with the constant `migrationNames` of the test file (D-64). |
  | Store | The same method as for a read-model class (D-137). |
  | Route | `exports.default.fetch()` from `'cloudflare:workers'`, with a setup file that imports `'cloudflare:test'` (D-88) |
  | Problem response | `toProblem()` with a fake error, then the status, the `code`, and the members of the problem response. For a `ConsumerError`: status 202 and the body `{ ulid }`. |
  | Error page | `toErrorPage()` with a fake error, then the status, the content type, the two headers of `htmlPage()`, and the text of the page. For a `ConsumerError`: the page with status 202. |
  | Authentication guard | `exports.default.fetch()` from `'cloudflare:workers'`: a request to a public route, a request without authentication, and an authenticated request. The kit has no authentication guard (D-135). |
  | Cron | `exports.default.scheduled()` from `'cloudflare:workers'`: `scheduled()` calls `redeliver()` and `stats()` |
  | Layout | The layout with data, then the text of the result, in `test/views/layouts/app.test.js`. The route tests and the tests of `toErrorPage()` examine the pages and the partials (D-140). |

  The type of `exports.default` has no method `scheduled()`. Thus the cron test casts `exports.default` with JSDoc, first to `unknown` and then to `{ scheduled(): Promise<unknown> }`. This form passes the type check (D-80). The cron test does not import `src/index.js`.

  The tests also obey these rules:
  - An aggregate test compares the code of an error, for example `toThrow(expect.objectContaining({ code: 'NOT_FOUND' }))` (D-41).
  - The tests of `toProblem()` and of `toErrorPage()` use a plain Error with an error code of the kit, for example `NOT_FOUND`. They compare the status and the text of the error in the response (D-41, D-43).
  - The router tests of a `ConsumerError` make the error with a fake event. This event is a plain object with `meta`, because `testEvent()` accepts only a class of `src/events/`. Thus `test/http/router.test.js` does not use the example.
  - The test of status 500 makes sure that the log line contains the stack of the error and of its `cause` (D-72).
  - If a route has a path ULID and a body, the requests of its 404 test send a body that is valid. One route test sends a body that is not valid and a path value that is not a ULID. The response gets status 400 (D-35).
  - The route test of a `POST` body that is not JSON compares the status and the code `VALIDATION`. It also compares the `path` and the `code` of the issue. It does not compare the message of the issue (D-37). A second route test sends a body that is not JSON to the `PUT` route. The reason: the controller of each route with a body has its own `.catch(() => null)` (D-37).
  - One route test sends a ULID with small letters in the query field `after`, and the response gets status 400 (D-35).
  - `test/lib/html.test.js` does the tests of the tag `html`, of `raw()`, and of `htmlPage()`. These tests include a value that contains HTML, a page that is a plain string, and the two headers (D-128).
  - `test/lib/routes.test.js` does the tests of `named()`, of `route()`, and of `redirect()`. These tests include each error of `named()` and of `route()` (D-136, D-141).
  - `test/lib/durableObjects.test.js` does the tests of `readModel()` and of `store()`. Without a key, the stub is of the instance `'global'`. A key without an entry throws an error. The test also compares a binding object at module level with the object of a later access (D-139, fact 38). It uses only the binding `EVENT_STORE`, and it calls no method of the event store. Thus the recipe "remove the example" keeps this file.
  - A route test writes each path as text, not with `route()`. Thus it finds a wrong path in a routes file (D-141).
  - The web route tests examine the two headers on the page of a user and on a 404 error page. One web route test gets the page of a user with the email address `"><img src=x onerror=alert(1)>&'`. The test makes sure that the page contains only the escaped text (D-128).
  - A test of an HTML page does not compare markup across two lines (D-128).

- **D-87** **(detail)** `npm run coverage` writes a coverage report with `@vitest/coverage-istanbul`. The reason: the Workers Vitest plugin does not support V8 coverage (fact 24). The report has no threshold, and the check script does not run it.
- **D-88** The file `test/consumers/reactors.test.js` has no source file. Thus it is the exception to the name rule of the test files. It makes sure that no reactor imports a background command (D-59). If an approved change of `LAYERS` permits a command in a projection, the same change makes the test also read `src/consumers/projections/` (D-129).

  **(detail)** The test reads the text of each reactor and the class of each command. The recipe "remove the example" keeps this file.

  A test file has the name of its source file and the extension `.test.js`. Vitest runs only the files `test/**/*.test.js`. The setup file `test/setup.js` imports `'cloudflare:test'`. This import runs `src/index.js` before the tests of each file. Thus `Zeg()` and `setupDurableEvents()` run before each test file.

- **D-89** **(detail)** Each test file gets its own module state and its own storage. Each `Zeg()` call replaces all pairs and all middleware functions. Thus a `Zeg()` call in a test replaces the handlers of `src/index.js` for the tests that come after it in that file. A test does not use `vi.resetModules()`. The reason: a reset makes new class objects, and then `instanceof` fails.

## CI and deploy

- **D-90** A GitHub Actions workflow runs `npm ci` and `npm run check` on each push to `main` and on each pull request. Each push to `main` gets its own run. A new run for the same pull request stops the older run. On a branch other than `main`, only the pull request of the branch starts a run. The reason: before round 19, a push to a branch with an open pull request started two equal runs. **(detail)** It uses the Node.js version of `.nvmrc`. The concurrency group of a run contains the number of the pull request. For a push to `main`, it contains the commit SHA. Thus a second push to `main` does not stop the run of the first push.
- **D-91** The deploy is manual: `npm run deploy` runs `vite build`, then `wrangler deploy`. `README.md` has a recipe for a deploy from GitHub Actions. Some changes need two deploys in production:
  - a new event class before the code that records it
  - a new RPC method, or a new property of a return value, before the code that uses it
  - a schema change that durable-migrations does in two deploys (D-64).

  If a coding agent does not know if the project is in production, it asks the person. If the project is in production, the agent makes two changes, and it tells the person to deploy the first change before the second change. If a change needs `replay()`, the agent tells the person to run it (D-73).

  In production, the projection case for a new event is in the change that records the event, or in an earlier change. Then the read model gets each stored event of this class.

  If old events must fill a new column, `replay()` is not sufficient. The version guard refuses an event that is older than the row (D-56). Then the agent tells the person this limit, and asks what to do.

  In production, the first change of the recipe for `ETag` and `If-Match` adds the version to the return value of `getUser()`. In this change, the controller of `GET /api/users/:ulid` removes the version from the body. Thus the body stays the same. The second change gives the version in the `ETag` header (D-73).

  **(detail)** During a deploy, a Worker with the new code can call an instance with the old code (durable-migrations `docs/test-and-deploy.md`). Then a new property of a return value is `undefined`. The old code cannot load the new events of a later deploy (durable-events README, section "Run and deploy"). Thus a person must not roll back past a deploy that stored new events. This rule is for both groups (D-04).

- **D-92** Before the kit release, one test deploy runs from the work session. A smoke test sends requests with `curl` to all routes and to `index.html`. It also makes sure, through the Cloudflare API, that the cron trigger exists on the deployed Worker. **(detail)** The steps:
  1. The work session reads its network policy. If the policy blocks `api.cloudflare.com` or the `workers.dev` host of the Worker, the work session asks the owner.
  2. The owner gives a Cloudflare API token through the secure credential form of the work session. The token never appears in the chat or in a file.
  3. The Worker gets a temporary name, for example `morning-fire-smoke-test`.
  4. The work session deploys the Worker and runs the smoke test.
  5. After the test, the work session deletes the Worker and its Durable Object data.

  In phase 3, the owner did not give a token. The owner selected the Cloudflare MCP. Thus the MCP deployed the build through the Workers API, not with Wrangler (fact 25).

- **D-93** The kit has no Wrangler environments. Local development and production use the same configuration in `wrangler.jsonc`. The kit needs no secrets. `README.md` shows `.dev.vars` and `wrangler secret put` for later secrets. It also has a recipe for a staging environment with `CLOUDFLARE_ENV`. The secrets recipe adds the names of the secrets to `secrets.required` in `wrangler.jsonc`. For a local `.env` file with only Wrangler variables, for example `CLOUDFLARE_API_TOKEN`, the recipe adds `secrets.required` with an empty list (D-81).

  **(detail)** The reason: a local `.dev.vars` or `.env` file changes the output of `wrangler types`. Without the field `secrets`, `wrangler types --check` fails where this file does not exist, for example in CI (D-81, D-90).

## Documentation

- **D-73** `README.md` shows the admin calls as code recipes. These recipes are for people only (D-04). The recipes for an upcaster with `formerNames`, and for `ETag` with `If-Match` are for both groups. Thus they are recipe files in `docs/recipes/`, and `README.md` links to them (D-112).

  The steps for the row of the admin controllers are the exception. After the person approves the row, an agent does these steps (D-129). They are in the section "Admin calls" of `README.md`. These steps add the file `admin.js`, the row, and the self-test file. The last step is `npm run lint`.

  A run of an admin call against a deployed Worker, for example in production or in staging, stays a task for people (D-04). In `vite dev` and in the tests, an agent can run an admin call.

  The kit has no recipe that erases personal data, because durable-events cannot change or erase a stored event. A project selects its method for personal data before it stores the first event with personal data. The durable-events README, section "Secrets and personal data", describes two possible methods, and it recommends neither. The events of the example contain an email address. Thus this rule also applies to a project that keeps the example. The project has no method for personal data now (T-08).

  **(detail)** An example of a run in the tests is the cron test: `scheduled()` calls `redeliver()` and `stats()` (D-86).

- **D-110** `README.md` is for people. It contains the purpose, the quick start, the architecture, the scripts, and the folder layout. It also contains the deploy, the recipes for people (D-17, D-73, D-77, D-91, D-93), and the version list (D-13). It also gives the steps to rename a project (D-06), and links to the rules for both groups (D-04).
- **D-111** `AGENTS.md` is for coding agents. It contains these parts:
  - the scripts
  - the jobs of the libraries (D-20)
  - a checklist of rules
  - a table of the recipe files (D-112)
  - the definition of done (D-82)
  - a list of forbidden actions
  - a digest of the library rules (D-113).

  Each recipe is a file in `docs/recipes/`. An agent reads a recipe file only for its task. The reason: `CLAUDE.md` imports `AGENTS.md`. Thus each session loads all of `AGENTS.md` (D-115). Before round 19, the recipes were two thirds of `AGENTS.md`, and a usual task used one or two recipes. The library digest stays in `AGENTS.md`.

- **D-112** The recipes "add a command" and "add a route" each have a part with the full code of the create flow of the kit (D-34, D-36). This code contains `RegisterUser`, `RegisterUserHandler`, the method `register()`, `registerUserController()`, the line in `src/http/routes/api.js`, and their tests. Thus this code stays in `docs/recipes/` after the recipe "remove the example". **(detail)** The recipe files in `docs/recipes/` are:
  - `add-a-command.md`: add a command
  - `add-a-query.md`: add a query
  - `add-an-event.md`: add an event
  - `add-a-consumer.md`: add a consumer (with the rules of D-59)
  - `add-a-read-model-class.md`: add a read-model class. A part of this file gives a read model one instance for each key (D-139).
  - `add-a-migration.md`: add a migration
  - `add-a-route.md`: add a route
  - `change-an-event.md`: change an event, with an upcaster and `formerNames` (D-73)
  - `guard-against-lost-updates.md`: guard against lost updates with `ETag` and `If-Match` (D-73)
  - `remove-the-example.md`: remove the example. If the project removes all consumers, this recipe also removes the cron trigger and `scheduled()` (D-79). It keeps one pair of each kind, or it removes the option of that kind from `Zeg()` (D-122).
- **D-113** The digest of each library rule links to `node_modules/<package>/README.md` and to the docs on GitHub at the pinned commit (D-10). **(detail)** The digest covers the three libraries. The checklist of `AGENTS.md` gives the rules of the kit for zod and itty-router (D-32, D-40).
- **D-114** `AGENTS.md` shows the place for authentication: one authentication guard for the API router and the web router, in `src/http/guards/authentication.js` (D-121, D-135). The authentication guard makes sure that the request is authenticated. Then it puts the ID of the end user on the request. The controller puts this ID into the message (D-26).
- **D-115** `CLAUDE.md` contains only the line `@AGENTS.md`. The owner allows this file as an exception to the personal rule about `CLAUDE.md`. **(detail)** The reason: Claude Code before version 2.1.277 reads only `CLAUDE.md`, and the import gives `AGENTS.md` to it. Also, if both files exist, Claude Code reads only `CLAUDE.md` (fact 15).
- **D-116** This file, `docs/decisions.md`, stays in the kit for later agents. In a project, this file records the kit as the project copied it. A project changes it only to add or change a rule, for example for a new error code (D-41, D-43). The rules of `AGENTS.md` and the flow in its section "Jobs of the libraries" use the names of the example as patterns. The recipe files in `docs/recipes/` also use these names. `README.md` always describes the project.
- **D-117** All documents and code comments use ASD-STE100 Simplified Technical English. The section "Why Morning Fire?" of `README.md` is the exception. It is a text of the owner, in the words of the owner. An agent does not rewrite it. **(detail)** A code comment gives the D-ID of the rule that the code obeys.
- **D-118** **(detail)** `AGENTS.md` gives these facts and rules about the dev server and `vite preview` (fact 18):
  - `vite dev` prints the endpoints of the Local Explorer API for agents.
  - If only the npm process stops (`npm run dev`, `npm run preview`, `npx`, or `npm exec`), the Node.js process of Vite and the `workerd` process continue to run.
  - To stop `vite dev` or `vite preview`, send SIGTERM to the process group, or to the Node.js process of Vite.
  - After a SIGKILL to the Node.js process of Vite, also stop the `workerd` process.
- **D-119** **(detail)** Prettier also formats the Markdown files, with `proseWrap` set to `never`. Thus the format check also covers `README.md`, `AGENTS.md`, the recipe files in `docs/recipes/`, `CLAUDE.md`, and this file.

## Folder layout

- **D-120** **(detail)** The folders are by kind. `src/http/`, `src/consumers/`, and `src/views/` have one subfolder for each kind. Phase 2 gives each file. Round 16 added the subfolders of `src/http/` and `src/consumers/`. Revision 11 added `src/views/` (D-140).

  ```
  public/               static assets
  src/
    index.js            Zeg(), setupDurableEvents(), exports, fetch(), scheduled()
    http/
      router.js         the routers, the problem responses, and the error-page responses
      routes/           api.js and web.js: the lists of the routes
      guards/           the authentication guard (project, T-02)
      controllers/      api/ and web/: the controllers of each aggregate type
    commands/           Zeg pairs only: X.js and XHandler.js
    queries/            Zeg pairs only
    aggregates/         XAggregateRoot.js
    events/             one class in each file, class name = file name
    consumers/
      projections/      the consumers that write a read model
      reactors/         the consumers that dispatch a follow-up command
    read-models/        X.js for each read-model class
    stores/             AuthStore.js: the store of the authentication (project, T-02)
    middleware/         Zeg middleware functions
    lib/                html.js: the HTML helpers
                        durableObjects.js: readModel() and store()
                        routes.js: the names of the routes, and the URL helpers (D-141)
                        auth.js: the authentication helpers (project, T-02)
    views/              layouts/, pages/, and partials/: the HTML of the pages (D-140)
  test/                 the same folders as src/
    lint-fixtures/      the self-test files of the ESLint rules (D-84, D-129)
  docs/decisions.md     this file
  docs/recipes/         one file for each recipe (D-111)
  ```

- **D-121** Helpers are in `src/lib/`. The kit has the HTML helpers in `src/lib/html.js` (D-128), the stub helpers in `src/lib/durableObjects.js` (D-139), and the URL helpers in `src/lib/routes.js` (D-141). The views are in `src/views/` (D-140). A project puts its stores in `src/stores/` (D-137). The kit has no helpers for the controllers, no shared zod schemas, and no helper file for the errors or for the log lines (D-30, D-41, D-48, D-72). A project puts its authentication guard and its other access checks in `src/http/guards/` (D-135). **(detail)** Only Zeg pairs are in `src/commands/` and `src/queries/`. The reason: Zeg stops the Worker if a file in its glob output is not part of a pair (fact 4). `src/http/` contains only the routers, the routes, the controllers, the problem responses, and the error-page responses (D-120). The HTML of the error pages is in `src/views/pages/error.js` (D-140). The glob folders of Zeg and of durable-events are different folders, because the two libraries need different glob forms (fact 3). The project adds the helpers of the authentication in `src/lib/auth.js` (T-02).
- **D-122** **(detail)** The kit keeps at least one pair in `src/commands/` and one in `src/queries/`. If a project removes all pairs of one kind, it must also remove the option of that kind from `Zeg()`. The reason: Zeg stops the Worker for a glob output with no files (fact 4).
- **D-123** **(detail)** Each glob reads only the top level of its glob folder (`*.js`). The glob of the consumers has two patterns: `./consumers/projections/*.js` and `./consumers/reactors/*.js`. Zeg and durable-events do not get a file in a subfolder of a glob folder. The patterns of `import.meta.glob` stay relative, in `src/index.js` and in the tests. The import alias does not apply to them (D-127). The keys of a hand-written glob output also stay relative, for example the key `'../src/commands/SendWelcomeEmailHandler.js'` in `test/index.test.js` (D-89). A glob with an alias operates, but its keys have a different form (fact 29).
- **D-124** The folder of a consumer sets its order. Each projection runs before each reactor. The file names have no numbers (D-50). **(detail)** durable-events sorts the paths of a glob by character code (durable-events `src/config.js`). The path `./consumers/projections/` comes before the path `./consumers/reactors/`. In one folder, the consumers run in the order of their file names. A consumer does not depend on another consumer in the same folder. The durable-events README gives numbers in the file names. The kit does not need these numbers. A projection writes only its own read model. A reactor uses only the event, not a read model (durable-events README, section Consumers).
- **D-125** **(detail)** An aggregate class extends `AggregateRoot`, and it is the default export of its file in `src/aggregates/`. In `applyEvents()`, a `switch (true)` with `instanceof` cases gives each case the type of its event class (D-80). An aggregate has no field with the names `ulid`, `version`, `unsavedEvents`, `recordThat`, `save`, or `withMetadata`. `AggregateRoot` uses these names, and `load()`, `start()`, and `fromHistory()` throw a `USAGE` error for such a field (durable-events `src/aggregate-root.js`, constant `RESERVED`).
- **D-126** **(detail)** The Worker entry `src/index.js` has this order: `Zeg()`, `setupDurableEvents()`, the class exports, and the default export.
- **D-127** An import of a file from another folder uses an import alias of the form `#/<folder>/<file>.js`, for example `import UserRegistered from '#/events/UserRegistered.js';`. This rule applies to the source files and to the test files. It also applies to an import that goes down into a folder: `src/index.js` imports `#/http/router.js`. A relative import with `./` is only for a file in the same folder. The patterns of `import.meta.glob` stay relative (D-123). The field `imports` of `package.json` has one entry: `"#/*": "./src/*"`. A new folder in `src/` needs no new entry. Node.js accepts an import that starts with `#/` only from versions 24.14.0 and 25.4.0. Thus the range of `engines.node` starts at 24.14.0 (D-14, fact 35). The entry also gives the path `#/index.js` to the Worker entry. No code imports the Worker entry. In `src/`, no row of `LAYERS` permits this path (D-129). In `test/`, no ESLint rule blocks it. **(detail)** The field `imports` of `package.json` is the only configuration (fact 28). The ESLint rule `no-restricted-imports` forbids an import that starts with `../`, and an import of the form `./folder/file.js` (D-84). In a view, ESLint also refuses each import with `./`. Thus a view imports a view of the same folder also with its import alias (D-129, D-140). This rule does not examine a JSDoc type, a dynamic `import()`, or a glob pattern (fact 30). The alias rule also applies to a JSDoc type and to a dynamic `import()`. A wrong alias makes the type check fail with the error TS2307 (D-80). The kit has no alias for `test/`. A test helper stays in the folder of its test, or the project adds an alias for `test/`. The order of the imports in a file is: the packages, then the import aliases in alphabetical order, then the files of the same folder. The project adds the alias `#test/` (T-06).

## Process

- **D-130** The work has three phases. After each phase, the work stops until the owner approves the phase.
  1. Phase 1 writes this file.
  2. Phase 2 writes `docs/syntax.md`: each file of the kit, and the syntax of each file. `docs/syntax.md` is a work file for the approval of the owner. Phase 3 deletes it before the pull request.
  3. Phase 3 writes the code, the tests, `README.md`, `AGENTS.md`, and `CLAUDE.md`, and it runs the test deploy (D-92).
- **D-131** Commits, pushes, and pull requests occur only when the owner asks.
- **D-132** The work branch is `feat/starter-kit`. The branch `main` gets one first commit with `LICENSE` and `.gitignore`. The pull request goes from `feat/starter-kit` to `main`.
- **D-133** The author and the committer of each commit are `Otar Chekurishvili <otar@hey.com>`. Commit messages, code comments, and documents contain no attribution to AI tools. Thus a commit has no `Co-Authored-By` line for an AI tool, and a document has no "generated with" text. A commit message has the form `<type>: <description>`. D-131 and D-133 come from the personal rules of the owner.

## Project: morning-fire-todo

The project morning-fire-todo is a copy of the kit. It is a todo app with HTML pages for people and a JSON API with tokens. The owner made T-01 to T-06 in two rounds of questions on 2026-12-19. The owner made T-07 on 2026-12-21, and T-08 on 2026-12-22. The answers of the owner have no mark. The details have the mark **(detail)**.

The IDs of the project have the prefix `T-`, because the kit uses each next `D-` ID for its own new decision. Thus an update of the kit does not change an ID of the project. The last part of the section [History](#history) gives the old IDs.

- **T-01** The web pages of the project obey D-136: they use HTML forms and no script. The API routes keep the status codes of D-34 and D-49. **(detail)** These rules apply only to the project:
  - The project has no `public/index.html`. Thus the path `/` goes to the Worker. This rule replaces the part of D-45 and D-78 about `public/index.html`.
  - `GET /` sends the browser to `/todos` with status 303. This route and the pages with a form only (`GET /signup` and `GET /login`) make no message.
  - `POST /account/api-token` returns a page with status 200, because the page shows the new API token one time (D-136, T-02). The page has the header `cache-control: no-store`.
  - The attributes of an input, for example `required` and `maxlength`, let the browser examine a value before it sends the form. The controller examines each value again (D-30).
- **T-02** A person logs in on the web with an email address and a password. A session cookie identifies the person on the web routes. An API token identifies the person on the API routes. Each person has at most one API token. A new API token replaces the old API token. There is no list of the API tokens. **(detail)** These rules apply:
  - The store `AuthStore` in `src/stores/AuthStore.js` keeps the password hashes, the sessions, and the API tokens. One instance, `'global'`, keeps all data. These values are not in an event (D-137).
  - On 2026-12-21, the owner examined the store again and kept it. D-137 gives the reasons.
  - The table `accounts` makes each email address unique, without regard to the case of the letters. `RegisterUserHandler` adds the account before it saves the new user. If an account has the email address, the handler throws an Error with the code `DOMAIN_RULE`, and the response gets status 409. This reservation replaces the limit of D-53.
  - `src/lib/auth.js` contains the helpers. A password hash is PBKDF2 with SHA-256, 100000 iterations, and a random salt of 16 bytes. workerd refuses more than 100000 iterations. `crypto.subtle.timingSafeEqual()` compares the hashes.
  - For an unknown email address, `StartSessionHandler` also derives a hash. Thus the time of the response does not show if an account has the email address.
  - A token is 32 random bytes in base64url. A controller makes the token. The message and the store have only the SHA-256 hash of the token.
  - A session expires after 30 days. The cookie has the attributes `Path=/`, `HttpOnly`, `Secure`, `SameSite=Lax`, and `Max-Age`. A new session deletes the expired sessions.
  - The authentication guard reads the header `Authorization: Bearer <token>` only for a path under `/api`. It reads the session cookie only for each other path.
  - The function `authenticationGuard()` makes the list of the public routes with `route()` (D-135, D-141).
  - The public routes are `GET /signup`, `POST /signup`, `GET /login`, and `POST /login`. A public route also reads the session, but it does not need one. Then the layout shows the correct links (T-04).
  - The guard first examines the header `Origin` (D-136). For each request with a method other than `GET` and `HEAD`, it refuses another origin with the error code `UNAUTHENTICATED`. This rule includes the API and the public routes. A request without the header `Origin` passes. The cookie attribute `SameSite=Lax` also stops such a request in a usual browser.
  - The guard puts `{ ulid, email }` on `request.user`, and the hash of the token on `request.tokenHash`. A controller puts `request.user.ulid` into the message (D-114). `endSessionController` puts `request.tokenHash` into `EndSession`.
  - A controller does not use `env` (D-26). Thus the sign-up, the log-in, the log-out, and the changes of the API token are commands. The command handlers write the store. The command handlers and the authentication guard read it.
  - The binding of the store is `AUTH_STORE` (D-137).
  - The owner approved these changes of the layer rules of the kit (D-129):
    - the row `authentication guard` of `AGENTS.md` (D-135), with the import of `#/lib/auth.js` also
    - the import of `#/http/guards/*.js` in the row `router`
    - the import of `#/lib/auth.js` in the row `command handler`.
  - The self-test file of the row `authentication guard` is `test/lint-fixtures/src/http/guards/authentication.js`. The self-test file of the row `command handler` also has the permitted import of `#/lib/auth.js`.
- **T-03** The project has two more error codes: `UNAUTHENTICATED` and `INVALID_CREDENTIALS`. Both get status 401 (D-41, D-43). **(detail)** These rules apply:
  - `UNAUTHENTICATED`: the authentication guard refuses the request. On the API, the response is a problem response with status 401. On the web, the response has status 303 and the header `Location: /login`. It is not an error page.
  - `INVALID_CREDENTIALS`: `StartSessionHandler` finds no account for the email address, or the password is not correct. The text of the error is the same for the two cases.
  - Each problem response with status 401 has the header `WWW-Authenticate: Bearer`, because RFC 9110 requires it. An error page with status 401 does not have this header, because the web uses no HTTP authentication scheme. Only `POST /login` gives this error page.
  - `TITLES` in `src/http/router.js` has the entry `401: 'Unauthorized'`.
- **T-04** Each page and each error page has one layout: `appLayout({ title, user }, content)` of `src/views/layouts/app.js` (D-140). The layout has a header with the name of the app and the links. The content is in the element `main`. **(detail)** These rules apply:
  - With a user, the header has the links to the todos and to the account page, and a form to log out. Without a user, it has the links to log in and to sign up.
  - The layout adds the style sheet `/styles.css` and the icon `/favicon.svg` of `public/` to each page. The Content-Security-Policy permits these files, because they have the same origin (D-128).
  - The style sheet has only a light color scheme. It sets `color-scheme: light`. Thus the browser also shows its own controls in light colors. The pages have no inline style.
- **T-05** The todos are the feature of the project. A person can add a todo, list the todos, change the title of a todo, mark a todo as done or as not done, and delete a todo. Each feature is on the web and on the API. **(detail)** These rules apply:
  - The aggregate is `TodoAggregateRoot`. Its events are `TodoAdded`, `TodoRenamed`, `TodoCompleted`, `TodoReopened`, and `TodoDeleted`.
  - Each command has the ULID of the user. For a user that is not the owner, and after the delete, the todo does not exist, and the error code is `NOT_FOUND`. Thus a person cannot find the todos of another person.
  - `TodosProjection` writes `TodosReadModel`. A deleted todo keeps its row with `deleted = 1`. Thus the version guard also refuses an older event after the delete (D-56).
  - A title has 1 to 200 characters. zod removes the spaces at the two ends first.
  - The web page of the todos and the API use the same list query, with `limit` and `after` (D-46).
  - The project keeps the user part of the example for the accounts: `UserAggregateRoot` with `register()`, `UsersProjection`, `UsersReadModel` with `addUser()` and `getUser()`, `GetUser`, `RegisterUser`, and `WelcomeEmailReactor`. The project removed the API routes of the users, `ChangeUserEmail`, `UserEmailChanged`, `ListUsers`, and the web route `GET /users/:ulid`. D-45, `AGENTS.md`, and the recipes still use these names as patterns (D-116).
  - The API routes need an API token. The sign-up, the log-in, and the changes of the API token are only on the web. `README.md` gives all routes (D-78).
- **T-06** `package.json` has a second entry in the field `imports`: `"#test/*": "./test/*"`. The helper `test/session.js` uses it, because the route tests of more than one test folder use this helper (D-127). **(detail)** `newSession()` writes an account, a session, an API token, and the row of the user directly to the store and to the read model. It returns the session cookie and the header `Authorization`. Thus a route test needs no sign-up and no log-in (D-86).
- **T-07** Each read model of the project and the store `AuthStore` have one instance, `'global'` (D-62, D-139). Thus the table `NAMES` of `src/lib/durableObjects.js` has no entry. **(detail)** The reasons:
  - `UsersReadModel` can use the ULID of the user as the key. `TodosReadModel` cannot, because four of the five todo events have no ULID of the owner (T-05). D-139 needs the key in each event of the projection.
  - The table `accounts` of `AuthStore` makes an email address unique, and only one instance can do this (T-02).
  - The project is on Cloudflare. A new entry for a store with data in production is not permitted (D-137).
- **T-08** The events of the project do not change for the rule about personal data of D-73. The event `UserRegistered` contains the email address. durable-events cannot change or erase a stored event. Thus the project cannot erase an email address from the event store. The method for personal data is an open point of the owner. **(detail)** These rules apply:
  - The project never called `forget()`. Thus no aggregate of the project is erased, and the update of durable-events needs no change of the stored data.
  - Until the owner selects a method, an agent puts no more personal data in an event. If a task needs it, the agent asks the owner.
  - `README.md` gives this limit in the section "Limits".

## Facts

The facts come from the examination of the libraries, from the spike, from the review kit, and from the phase 2 review, on 2026-12-05. Facts 28 to 34 come from the prototypes and the reviews of round 17, on 2026-12-08.

1. The spike ran on Node.js 22.23.5. It passed these steps: the install, `vite build`, `vite dev`, `vite preview`, and 4 of 4 tests in workerd. No library code changed. The scope of the spike was smaller than the kit:
   - It used the versions of the first table of D-13, except itty-router: the spike had no router.
   - It installed the three libraries from local folders (`file:`), not as git dependencies (D-10). The tools had `^` ranges.
   - Its `wrangler.jsonc` used the field `migrations`, not `exports`.
   - Its tests called `worker.fetch()` of the imported entry, not `exports.default.fetch()`.
   - It had no static assets and no cron trigger.
2. `npm view` gives 404 for `@otar/zeg`, `durable-events`, and `durable-migrations`.
3. Zeg needs `import.meta.glob(..., { eager: true })` without the `import` option (`otar/zeg` `src/zeg.js` lines 184-189, D-07 of Zeg). durable-events needs `{ eager: true, import: 'default' }` (durable-events `README.md`, section Quick start).
4. Each file in a Zeg glob output must be part of a pair (D-10 of Zeg). A glob output with no files stops the Worker (`src/zeg.js` lines 173-176, D-09 of Zeg).
5. Zeg rejects a plain object as a message (D-27 of Zeg). A middleware function cannot give a changed message to the handler, because `next()` has no arguments (D-83 of Zeg).
6. `EventStore` has no constructor. It creates the tables `events` and `deliveries` with `CREATE TABLE IF NOT EXISTS` at the first write (durable-events `src/event-store.js` lines 3-31). In the spike, a subclass with a migration that created a table named `events` broke `save()`. A subclass method named `load`, `append`, or `stats` replaces a library RPC method.
7. The design log of durable-events plans a future table for its schema version, without a name (durable-events `docs/syntax-plan.md` line 857). durable-migrations keeps its history in the table `_migrations`. Thus a future library table can have the same name.
8. A build with minify and without `keepNames` does not start (spike). Without `keepNames`, Rolldown can also rename a class if two modules use the same class name. The durable-events docs call this a known bundler behavior, but no test covered it (durable-events `docs/syntax-plan.md` section 7.4).
9. `zod` and `zod/mini` run in workerd with no eval warning. zod reads `navigator.userAgent`. If the value contains `Cloudflare`, zod does not use `new Function` (`zod/v4/core/util.js` line 224). A `zod/mini` error is not `instanceof ZodError` (spike).
10. After minify and gzip with Rolldown, `zod` is 24 KB and `zod/mini` is 5 KB.
11. Cloudflare calls the Wrangler field `migrations` legacy. The field `exports` declares Durable Object classes. A Worker cannot use the two fields together. After a Worker uses `exports`, it cannot use `migrations` again (https://developers.cloudflare.com/durable-objects/reference/durable-objects-migrations/).
12. `@cloudflare/vite-plugin` 2.0.0-rc.9 reads `cloudflare.config.ts` and deploys with `cf deploy` (https://developers.cloudflare.com/workers/vite-plugin/v2-beta/).
13. A stub keeps the error of a failed start of a Durable Object. The Worker must get a new stub (durable-migrations `docs/how-it-works.md` line 61).
14. The Vite plugin builds static assets if `public/` is not empty. The plugin sets `assets.directory` in the Wrangler file of the build output, `dist/<worker>/wrangler.json` (https://developers.cloudflare.com/workers/vite-plugin/reference/static-assets/).
15. Claude Code 2.1.277 or later reads `AGENTS.md` if no `CLAUDE.md` and no `CLAUDE.local.md` exist. If both `CLAUDE.md` and `AGENTS.md` exist, Claude Code reads only `CLAUDE.md`. A `CLAUDE.md` with the line `@AGENTS.md` imports `AGENTS.md` (https://code.claude.com/docs/en/memory).
16. `wrangler` 4.171.0 needs Node.js 22.12.0 or later. `vitest` 5.1.2 needs Node.js `^22.12.0 || ^24.0.0 || >=26.0.0` (`npm view <package> engines`). ESLint 10.16.0, `@eslint/js` 10.0.1, espree, and eslint-scope need Node.js `^20.19.0 || ^22.13.0 || >=24` (the `engines` fields in `package-lock.json`, the phase 2 review).
17. After a `ConsumerError` from `save()`, the event store contains the events. The README says: do not run the command again. The next `save()` of the aggregate, or `redeliver()`, delivers the events (durable-events `README.md`, sections Errors and Delivery).
18. `vite dev` detects an AI agent and prints the endpoints of the Local Explorer API (spike). In the phase 2 review, four experiments with `npx vite dev` gave the results 1 to 4. One experiment with `npm run dev` gave the result 5:
    1. SIGTERM to the `npm exec` process: the Node.js process of Vite and `workerd` continue to run.
    2. SIGTERM to the Node.js process of Vite: `npm exec`, `sh`, and `workerd` stop.
    3. SIGKILL to the Node.js process of Vite: `npm exec` stops. `workerd` continues to run.
    4. SIGTERM to the process group (`kill -TERM -<pgid>`): all processes stop.
    5. SIGTERM to the `npm run dev` process: `sh` stops. The Node.js process of Vite and `workerd` continue to run.

    Three experiments with `npx vite preview` gave the results 1, 2, and 4. One experiment with `npm run preview` gave the result 5.

19. `@cloudflare/vitest-pool-workers` is deprecated, and it supports only Vitest 4 (`npm view @cloudflare/vitest-pool-workers deprecated`).
20. The review kit tested itty-router 5.0.24, the field `exports`, `exports.default.fetch()`, and `scheduled()` with `redeliver()` and `stats()` in workerd. 7 of its 8 tests passed. The eighth test sent a request that no route handles, and it got the error of fact 21. The review kit had no function in the option `finally`.
21. The export `Router` of itty-router 5.0.24 has the options `catch` and `finally`, but no default 404. For a request that no route handles, `router.fetch()` returns `undefined`, and the response from workerd then gets status 500. Only `AutoRouter` adds a 404 response for this request (itty-router `Router.mjs`). In the review kit, a function in the option `finally` returned a 404 problem response for 5 of 5 unknown paths.
22. Wrangler 4.171.0 enables `nodejs_compat` by default for a `compatibility_date` of `2026-08-04` or later (`wrangler-dist/cli.js`, function `isNodejsCompatDefaultOn`). The three libraries import no `node:` module.
23. `redeliver()` throws a `USAGE` error if `setupDurableEvents()` got no consumers. Its default `limit` is 100 (durable-events `src/delivery.js`, functions `redeliver` and `requireConsumers`).
24. The Workers Vitest plugin does not support V8 coverage. It supports Istanbul coverage (https://developers.cloudflare.com/workers/testing/vitest-integration/known-issues/).
25. The test deploy of D-92 ran on 2026-12-05. The steps:
    1. The work session sent the output of `vite build` to a temporary helper Worker, which wrote it to a temporary KV namespace.
    2. The Cloudflare MCP read the files through the Cloudflare API, and uploaded them as the Worker `morning-fire-smoke-test`. The metadata was the metadata that Wrangler makes from `dist/morning_fire/wrangler.json`, with the field `exports`.
    3. The work session ran the smoke test with `curl`.

    The results: the Workers API accepted the upload. Both Durable Object namespaces had `use_sqlite: true`, and the cron trigger `*/5 * * * *` existed. `index.html`, each route, and four problem responses (400, 404, 404, and 409) got the expected status. Workers Logs showed one JSON object for each log line. The cron trigger ran at 19:55 and at 20:00 UTC with the status `success` (GraphQL Analytics API, dataset `workersInvocationsScheduled`).

    After the test, the work session deleted the two Workers, their Durable Object namespaces, and the KV namespace. `wrangler deploy` itself did not run, but `wrangler deploy --dry-run` passed in phase 3.

26. With the lock file before round 12, `npm ci` of npm 10.9.9 (Node.js 22.23.5) failed: "lock file's @types/node@18.19.130 does not satisfy @types/node@26.6.11". `npm ci` of npm 11.21.3 passed. `wrangler` 4.171.0 needs `cloudflare` 5.2.0, and `cloudflare` needs `@types/node` `^18.11.18`. `npm install --package-lock-only` of npm 10.9.9 changed only two packages. `@types/node` 26.6.11 and `undici-types` 8.9.0 are now at the top level. The old versions are under `cloudflare`. Then `npm ci` and the check script passed with npm 10.9.9 and with npm 11.21.3.
27. The `class_name` of a binding in `durable_objects.bindings`, and the key in `exports`, must match a Durable Object class that the Worker exports. An environment does not get the Durable Object bindings from the top level (https://developers.cloudflare.com/containers/configuration/wrangler/ and https://developers.cloudflare.com/durable-objects/reference/environments/).
28. `tsc` 7.0.2, Vite 8.4.1, and Vitest 5.1.2 read the field `imports` of `package.json` with no other configuration. A JSDoc type with an alias passes the type check. A wrong alias gives the error TS2307. An entry for a folder that does not exist makes no error. Vite resolves each alias in the build. The Worker bundle contains no alias. In round 18, the entry `"#/*": "./src/*"` gave the same results. `tsc` also gave the error TS2307 for the path `#/lib/nope.js`.
29. A glob with an alias operates in Vite 8.4.1, for example `import.meta.glob('#/events/*.js')`. But its keys have the form `/src/events/X.js`, not `./events/X.js`. The hand-written glob outputs of the tests use relative keys (D-89).
30. The ESLint rule `no-restricted-imports` examines an `import` declaration and an `export ... from` declaration. It does not examine a dynamic `import()`, a JSDoc type, or a glob pattern.
31. `z.ulid()` of zod 4.6.7 also accepts small letters. `isUlid()` of durable-events accepts only capital letters. `z.ulid().uppercase()` and `isUlid()` gave the same result for 31 test values. A ULID with small letters gets the issue `Invalid uppercase`. The value `not-a-ulid` gets two issues: `Invalid ULID` and `Invalid uppercase`. Each of these issues has the code `invalid_format`. For the body `null`, `z.object()` gives the issue `{ path: [], code: 'invalid_type', message: 'Invalid input: expected object, received null' }`.
32. A `ConsumerError` always has an event. Its property `aggregateUlid` comes from this event (durable-events `src/errors.js`). `replay()` and the method `redeliver()` of an aggregate class also throw a `ConsumerError` (durable-events `src/delivery.js`). The function `redeliver()` does not throw it. It puts each error into the list `errors` of its result.
33. `JSON.stringify()` of an Error gives `{}`. With the list `['name', 'message', 'code', 'stack', 'cause']` as the second argument, the result contains these fields of the error and of each `cause`, with no depth limit. The expression `JSON.parse(JSON.stringify(error ?? null, [...]))` throws for a circular `cause`, for a thrown Symbol, and for a thrown function. It also throws for a BigInt as the thrown value, and for a BigInt in one of the five fields at each depth of `cause`. It also throws if a method `toJSON()` of the thrown value or of a `cause` throws. It also throws if the method `toJSON()` of the thrown value returns `undefined`. A thrown string gives the string. A thrown plain object without these five fields gives `{}`. For a `ConsumerError`, `JSON.stringify()` uses the method `toJSON()` of the error. Thus the result does not contain the stack of the `ConsumerError`. The list also removes the other fields of `toJSON()`, for example `consumer` and `aggregateUlid`.
34. Prettier 3.10.2 formats a template literal with the tag name `html` as HTML. Thus the white space of a page changes with the format.
35. Node.js 22.23.5 refuses the import `#/lib/html.js` with the error `ERR_INVALID_MODULE_SPECIFIER`. With the old entry `"#lib/*": "./src/lib/*"`, the same Node.js version accepts the import `#lib/html.js`. Node.js accepts an import that starts with `#/` from versions 24.14.0 and 25.4.0 (the history of the section "Subpath imports" of the Node.js documentation, and https://github.com/nodejs/node/pull/60864). On Node.js 22.23.5, Vite 8.4.1, Vitest 5.1.2, and `tsc` 7.0.2 accept the entry `"#/*": "./src/*"`, and the check script passes. No file that Node.js runs imports an alias.
36. In `vite dev` with Vite 8.4.1, after a change of `src/http/routes/api.js`, this file and `src/http/router.js` run again. `src/lib/routes.js` does not run again. Thus its map keeps the names of the earlier run. In `vite dev`, `import.meta.hot` has a value. In Vitest and in the build output, it has no value.
37. In workerd 1.20261201.1, `Response.redirect('/', 303)` throws `TypeError: Unable to parse URL: /`. With a full URL, for example `https://example.com/`, the response gets status 303.
38. In workerd 1.20261201.1, each access of `env.NAME` gives the same object. An experiment of 2026-12-22 kept `env.USERS_READ_MODEL` and `env.EVENT_STORE` in constants at module level. Then it compared these constants with `env.NAME` during a request, in a query handler, in a command handler, and in a projection. In Vitest, in `vite dev`, and in the build output with `vite preview`, each comparison gave `true`. No known Cloudflare document promises the same object. No test in a deployed Worker ran. If the objects are different, each call with a key throws the error for a missing entry (D-139). `jurisdiction()` makes a new object (workerd `src/workerd/api/actor.c++`, method `DurableObjectNamespace::jurisdiction`). Local workerd throws the error `Jurisdiction restrictions are not implemented in workerd.` for this method.
39. durable-events has no function that changes or erases a stored event. The commit of D-10 removed `forget()` of an aggregate class and `forget()` of a consumer (durable-events `CHANGELOG.md`, section Unreleased).
40. The state `deleted` of an entry in `exports` deletes the namespace of the class and all its data permanently. The code of the Worker must not contain the class. No other Worker can have a binding for the namespace (https://developers.cloudflare.com/durable-objects/reference/durable-objects-migrations/).
41. `tsc` 7 gets the key type of `new Map([...])` from the first entry, also with a JSDoc type `Map<unknown, ...>` on the constant. In an experiment of 2026-12-22, a table with the bindings of two different classes gave the error TS2769. Two bindings of one class gave no error. The code ran correctly. With the JSDoc type on a separate array, `tsc` found no error in the correct entries, and it found an entry without a function.

## History

- Revision 1, 2026-12-05: the first version, after six rounds of questions.
- Revision 2, 2026-12-05: corrections after three reviews of revision 1 (fidelity to the answers, technical facts, and STE), and the answers of round 7. The changes:
  - New terms: owner, kit release, end user, user, the three libraries, spike, review kit, ULID, glob folder, outside effect, version guard, admin call, and recipe. The section "Background facts" is now "Facts".
  - The answers of round 7:
    - the exception for an outside effect (D-22, D-58)
    - the retry rule of a create request (D-36)
    - no unique email addresses (D-53)
    - JSON log lines for the dispatches, with errors only in the route (D-70, D-72)
    - `docs/syntax.md` only as a work file (D-130)
    - the four extras stay (D-13, D-92, D-93)
    - `<Class>.migrations.js` in a flat folder (D-64, D-120)
    - a rule for both groups in `AGENTS.md` (D-04, D-55, D-73).
  - The technical corrections:
    - the `finally` 404 of the router (D-40, D-78)
    - the `isUlid()` check of a path ULID (D-30, D-35)
    - `AGGREGATE_TYPE_MISMATCH` in the create flow (D-36, D-43)
    - the lease of a delivery (D-24)
    - the `engines.node` range (D-14)
    - the `jsconfig.json` settings (D-80) and `.prettierignore` (D-81)
    - the cron test (D-86) and the Istanbul coverage (D-87)
    - the cron trigger after the removal of all consumers (D-79, D-112)
    - the reasons of D-12, D-25, D-44, D-75, D-76, and D-115.
  - The **(detail)** mark now shows only the proposals, the details, and the library facts. The answers of the owner have no mark.
  - D-73 moved to the section "Documentation". Facts 1, 8, 14, 15, and 17 changed. Facts 20 to 24 are new. The old fact 18 (the limits of the Free plan) supported no decision, and it is removed.
- Revision 3, 2026-12-05: corrections after the two reviews of phase 2 (STE, and fidelity to the decisions and the technical facts), and the answers of round 8. When the owner approves phase 2, the owner also approves revision 3. The changes:
  - The answers of round 8:
    - the `engines.node` range for ESLint (D-14, fact 16)
    - two exceptions to the rule for errors in the log (D-72)
    - "script" for an npm script and "shell command" for each other command line. The term "Check command" is now "Check script" (D-80, D-81, D-82, D-87, D-110, D-111).
    - the test of the problem responses and the route test for 409 `DOMAIN_RULE` (D-86)
    - the tool versions that phase 2 selected (D-13, fact 1).
  - The other corrections:
    - the form of the log line of `logDispatch` (D-70, D-72)
    - the form of the cron test, without an import of `src/index.js` (D-86)
    - how to stop the dev server (D-118, fact 18)
    - the route helpers in `src/lib/request.js` (D-120, D-121).
  - New decisions for the rules of phase 2: D-28, D-29, D-37, D-38, D-39, D-47, D-48, D-49, D-66, D-84, D-88, D-89, D-119, D-123, D-124, D-125, and D-126.
  - New terms: script, shell command, check script, problem response, log line, idempotency key, object key, and email address. Other new terms: aggregate type, upcaster, helper, Worker entry, dev server, and reservation pattern.
  - STE corrections in the whole file:
    - "email address" for the value of the field `email`
    - "problem response" in place of "error response", and "log line" in place of "JSON object"
    - "object key" for the key of a JavaScript object
    - "check" only as a noun
    - ". Thus" in place of ", thus"
    - "the response gets status N" in place of "gives N"
    - "the function in the option `finally`" for itty-router (D-40, facts 20 and 21).
- Revision 4, 2026-12-05 and 2026-12-06: the result of the test deploy, the answers of rounds 10 to 14, and the corrections after the reviews and the recipe tests of phase 3. The changes:
  - The test deploy passed with the field `exports` (D-61, D-92, fact 25).
  - The answers of round 10:
    - only ULIDs in a path (D-35)
    - the changes that need two deploys in production, and the tasks of the person (D-91)
    - the sources of four rules of `AGENTS.md` (D-47, D-85, D-117, D-125)
    - the handler of `forget()` as a second exception (D-22)
    - an event with no fields (D-38)
    - the status of each write route that makes no new aggregate (D-49)
    - `secrets.required` in the secrets recipe (D-93).
  - The answers of round 11:
    - a new property of a return value in the deploy order, and the limit of `replay()` for a new column (D-91)
    - the lookup by a field (D-46)
    - the term Instance, also in the table of D-86.
  - The answers of round 12:
    - this file records the kit in a project, and `README.md` describes the project (D-116)
    - the parts with the code of the create flow in the recipes (D-112)
    - a method `forget()` only in a consumer that keeps data of an erased aggregate type (D-73)
    - the new lock file for npm 10 and npm 11 (fact 26).
  - The other corrections:
    - the answers of the owner moved before the **(detail)** mark (D-22, D-38, D-46, D-49, D-91, D-93)
    - the sources of four rules of `AGENTS.md` (D-51, D-61, D-77, D-80)
    - the test of the problem responses for a new error class (D-86)
    - the rule against a rollback, for both groups (D-91)
    - STE corrections, for example a vertical list in D-91 and "work session" in D-92 and fact 25.
  - The answers of round 13:
    - the rename steps replace step 1 of the quick start and remove their own section (D-06)
    - the tests with a path ULID that is not valid in the examples (D-86)
    - npm 10 for each change of `package-lock.json` (D-12)
    - `test/http/router.test.js` for the 404 of the router (D-86).
  - The other corrections of round 13:
    - the source of the rule for the exports of the Durable Object classes (D-61, fact 27)
    - the rules of the route tests and of the cron test (D-86)
    - the answer of round 7 before the **(detail)** mark (D-55)
    - the terms Work session and Primary key
    - the list of the code of the create flow, with the method `register()` and the router line (D-112)
    - STE corrections in D-91, D-112, D-116, and fact 26.
  - The answers of round 14:
    - the flow in the section "Jobs of the libraries" of `AGENTS.md` stays the flow of the example (D-116)
    - the first of the two changes for `ETag` keeps the body of `GET /api/users/:ulid` (D-91)
    - the cron trigger, `scheduled()`, and a simple cron test after the recipe "remove the example" (D-79).
  - The other corrections of round 14:
    - the list of the corrections of round 13 in this history.
- Revision 5, 2026-12-06: the answers of round 15. The changes:
  - The repository `otar/durable-events` is public (D-11).
  - `README.md` and `AGENTS.md` have no text about the private repository now (D-11).
- Revision 6, 2026-12-07: the answers of round 16. The changes:
  - The files in `src/http/` are the routers, the routes, and the controllers (D-40, D-47, D-48):
    - `src/http/router.js` contains the configuration of the routers, the problem responses, and the error pages. `src/http/problem.js` is removed.
    - `src/http/routes/api.js` and `src/http/routes/web.js` contain the lists of the routes.
    - The controllers are in `src/http/controllers/api/` and `src/http/controllers/web/`. Each controller writes its `z.object()` inline (D-30).
  - The example has a web route with an HTML page, and the web errors get an error page (D-42, D-43, D-45, D-78).
  - The create controller makes the ULID. The create handler has no retry code, and a repeated create request makes a second aggregate (D-34, D-36).
  - An aggregate method returns nothing. The handler calls `save()` in a separate statement (D-22, D-52).
  - The consumers are in `src/consumers/projections/` and `src/consumers/reactors/`. Their file names have no numbers (D-50, D-123, D-124).
  - New terms: API route, web route, controller, and error page. The terms Route, Glob folder, Projection, Reactor, and Helper changed.
  - The tests of `toProblem()` moved to `test/http/router.test.js`. The route test of the ULID of another aggregate type is removed (D-86).
- Revision 7, 2026-12-08: the answers of round 17. The changes:
  - The eight decisions of the owner:
    - An import of a file from another folder uses an import alias. ESLint forbids a relative import of such a file (D-84, D-127).
    - Round 17 removed `src/lib/request.js` and its route helpers `pathUlid()`, `readBody()`, and `runCommand()`. A controller validates the body inline. It does not examine a path ULID, and it catches no error. The function in the option `catch` of the router makes the response with status 202 (D-35, D-37, D-40, D-42, D-43, D-44, D-48, D-49).
    - Round 17 removed `src/lib/schemas.js` with `ulidSchema` and `emailSchema`. A controller writes `z.email()` and `z.ulid().uppercase()` inline (D-30, D-35).
    - `src/lib/html.js` has the tag `html`, `raw()`, and `htmlPage()`. `escapeHtml()` is not an export now. `htmlPage()` sets two headers on each HTML page and each error page (D-05, D-48, D-128).
    - Round 17 removed `src/lib/errors.js` with the classes `NotFoundError` and `DomainRuleError`. The kit now throws a plain Error with an error code of the kit: `NOT_FOUND` or `DOMAIN_RULE` (D-41, D-43, D-52).
    - Round 17 removed `src/lib/log.js` with `errorFields()`. Three places write the log expression, and the owner accepted its limit (D-72).
    - The migrations are one object literal in the constructor of the read-model class. Round 17 removed the file `<Class>.migrations.js` (D-63, D-64).
    - The RPC method `putUser()` of `UsersReadModel` has the new name `addUser()`. It is still an upsert with the version guard (D-56). The kit is a template. Thus one change gives the new name. A project in production makes two changes for a new name of an RPC method (D-91).
  - New decisions: D-127 for the import aliases, and D-128 for the HTML pages.
  - The other changed decisions:
    - the flow of the example, without the check of the path ULID (D-27)
    - "the router" in place of "the route" for the writer of an error in a request (D-72)
    - the rule `no-dupe-keys`, the reason for `sort-keys`, and the Prettier layout of a template with the tag `html` (D-83)
    - the tests of round 17 (D-86)
    - "error code" in place of "error class" for a new rule of a project (D-116)
    - the folders and the helpers (D-120, D-121).
  - New notes: a static asset does not get the two headers (D-78), and the glob patterns stay relative (D-123).
  - New terms: import alias and error code. The terms Object key, Error page, and Helper changed.
  - Facts 28 to 34 are new.
  - The changes of the API:
    - After a `ConsumerError`, the response of each API route gets status 202 with the body `{ ulid }`. Before, the 202 response of a `PUT` route had no body (D-44, D-49).
    - A write request with a body that is not valid and a path value that is not a ULID gets status 400. Before, it got status 404 (D-35).
    - For a read request with a path value that is not a ULID, the `detail` of the 404 response is the text of the handler. An example is `The user does not exist.` Before, the `detail` was `The resource does not exist.` (D-35).
    - A body that is not JSON gets the zod issue code `invalid_type`. A ULID that is not valid in a query string gets the zod issue code `invalid_format` (D-35, D-37).
    - Each HTML page and each error page has the two headers of `htmlPage()` (D-128).
- Revision 8, 2026-12-08: the answers of round 18. The changes:
  - One import alias `#/` for the folder `src/` replaces the nine import aliases of the folders of `src/`. The field `imports` of `package.json` has one entry: `"#/*": "./src/*"`. Each import of a file from another folder has the form `#/<folder>/<file>.js` (D-127).
  - The field `engines.node` is `^24.14.0 || >=26.0.0`. Before, it was `^22.13.0 || ^24.0.0 || >=26.0.0`. Node.js 22 and Node.js 24.0 to 24.13 refuse an import that starts with `#/` (D-14, fact 35).
  - The Worker entry has the path `#/index.js`. No ESLint rule blocks this path (D-127).
  - The term Import alias changed. Facts 28 and 29 changed. Fact 35 is new.
- Revision 9, 2026-12-17: the answers of round 19. The changes:
  - CI runs on each push to `main` and on each pull request. Each push to `main` gets its own run. A new run for the same pull request stops the older run (D-90).
  - The ESLint rule `no-restricted-syntax` finds six mistakes that only a test or a review found before (D-35, D-37, D-41, D-84). D-84 gives the six mistakes.
  - The script `fix` runs `wrangler types`, `eslint --fix .`, and `prettier --write .`. Each recipe ends with `npm run fix` and `npm run check`. The script `test:watch` runs the tests in watch mode (D-81, D-82).
  - `public/index.html` has no table of the routes. It refers to the section API of `README.md`. Thus a change of a route changes one table, not two (D-78).
  - The recipes moved from `AGENTS.md` to `docs/recipes/`, one file for each recipe. `AGENTS.md` keeps a table of the recipe files. Thus each session loads one third of the text that it loaded before (D-111, D-112).
  - Without the field `secrets`, `wrangler types` also reads a local `.dev.vars` or `.env` file. `AGENTS.md` and `README.md` give this cause. For a local `.env` file with only Wrangler variables, a project adds an empty list to `secrets.required`. The section Secrets of `README.md` gives this step (D-81, D-93).
  - `.gitignore` also contains `.env*`. Wrangler reads a local `.env` file, for example for `CLOUDFLARE_API_TOKEN`.
- Revision 10, 2026-12-18 and 2026-12-19: the answers of rounds 20 to 24. The changes:
  - Each row of the table `LAYERS` in `eslint.config.js` is a layer. A row gives the permitted imports of its layer. ESLint reports an error for each other import, and for a file of `src/` that is in no row. A coding agent asks the person before it changes `LAYERS` (D-129).
  - ESLint reads the read-model bindings and the binding of the event store from `wrangler.jsonc`. Only a query handler and a projection use a read-model binding. A command handler can use each other binding except the binding of the event store, and it can call `fetch()`. A command handler imports one aggregate (D-22, D-129).
  - ESLint finds the usual forms of `env` other than `env.NAME`, also `env.valueOf()`. An object key and a name after a dot are not forms of `env`, for example `{ env: 'staging' }` and `body.env`. ESLint also finds each use of the router in the Worker entry other than `router.fetch(request)` (D-26, D-129).
  - In the Worker entry, `fetch()` has one parameter with the name `request`, and `scheduled()` has one parameter or none. These rules also apply to a method or a field of a class. The default export of the Worker entry has the form `export default { ... }`, without a getter or a setter for `fetch` or `scheduled`. The Worker entry and the read-model classes do not use the object `arguments` (D-26, D-129).
  - The constructor of a read-model class has the parameters `ctx` and `env`. A read-model class does not use `ctx.exports` or `this.ctx.exports`. It also does not get `exports` from `ctx` in a destructuring, for example `const { exports } = ctx` (D-25, D-129).
  - A read-model file contains only the read-model class. For other code, use a function in the same file. ESLint finds a second class only by the parameters of its constructor. For a second class without a constructor, or with `constructor()`, `constructor(ctx)`, or `constructor(ctx, env)`, this rule stays a written rule (D-129).
  - An aggregate is synchronous, and it does no input and no output (D-134).
  - A controller calls `command()` or `query()`, not both. Only a controller function with `export` in its declaration calls them, and its name ends in `Controller`. A controller does not call a second controller. The selector of the new names of `command` and `query` also finds the name of the other function, for example `query as command` (D-48, D-135).
  - One authentication guard does the authentication. It runs in the option `before` of the routers. In revision 9 and earlier, authentication was in the controller (D-05, D-114, D-135).
  - The authentication guard and the other access checks are in `src/http/guards/`. The check of the admin role is one of these access checks (D-121, D-135).
  - A handler imports only `env` from `cloudflare:workers`. For work after the response, a project uses a background command (D-26, D-71).
  - ESLint ignores each inline configuration comment in `src/`. It reports a warning for each such comment, and this warning makes the script `lint` fail (D-129).
  - The self-test files in `lint-fixtures/` contain lines that break the rules, with one forbidden name on each line. If a rule does not find a line, ESLint reports the unused disable comment. The script `fix` keeps these comments (D-82, D-129). The self-test file of the Worker entry has no line for the form `export { worker as default }` (D-129).
  - The person decides each change of the code of the layer rules in `eslint.config.js`. This code is `LAYERS`, each constant that a row uses, and each function and each block that makes the layer rules. A new error code is the exception. An approved change of this code includes the deletion of each self-test line that the change permits (D-82, D-129).
  - An agent or a person deletes an unused disable comment in `test/` with an edit (D-82).
  - The test `test/consumers/reactors.test.js` makes sure that no reactor imports a background command. If an approved change of `LAYERS` permits a command in a projection, the same change makes the test also read `src/consumers/projections/` (D-59, D-88).
  - D-84 names the constants `BASE_SYNTAX` and `BASE_IMPORT_PATTERNS` of `eslint.config.js`.
  - An admin controller writes the errors of an admin call to the log (D-72). The section "Admin calls" of `README.md` gives a row of `LAYERS` for the file `src/http/controllers/api/admin.js`, and the steps that add the row. After the person approves this row, an agent does these steps (D-04, D-73, D-129, D-135).
  - An agent does not run an admin call against a deployed Worker, for example in production or in staging. In `vite dev` and in the tests, an agent can run an admin call (D-04, D-73).
  - A project with an authentication guard has the test file `test/http/guards/authentication.test.js`. In such a project, each route test of a route that is not public sends an authenticated request (D-86, D-135).
  - In `src/`, no row of `LAYERS` permits the path `#/index.js`. Before, no ESLint rule blocked this path (D-127, D-129).
  - The answers of the owner moved before the **(detail)** mark (D-04, D-26, D-59, D-82, D-88, D-121, D-129, D-135).
  - New terms: admin controller, authentication guard, layer, middleware, read-model binding, and self-test file.
- Revision 11, 2026-12-22: the generic patterns of the project morning-fire-todo. The changes:
  - The self-test files moved from `lint-fixtures/` to `test/lint-fixtures/`. The constant `FIXTURES` in `eslint.config.js` changed with them, and `jsconfig.json` excludes the folder (D-85, D-120, D-129). The entries of the earlier revisions keep the old path.
  - New decisions D-136 to D-140: the HTML forms, the stores, the chain of a method and `save()`, the stub helpers, and the views.
  - New layer rules: the selector `getByName`, the rows `store`, `stub helpers`, and `view`, and the constant `NO_HTML_SYNTAX` (D-129, D-137, D-139, D-140).
  - `htmlPage(title, body, status)` became `htmlPage(page, status)`. The layout `appLayout({ title }, content)` makes the document. `redirect()` is new (D-128, D-136, D-140).
  - The error page of status 400 gives each field that is not valid (D-136).
  - Round 25 answered two open points. For a body that is not a form, the error page of status 400 gives only the message of zod (D-136). If a project has a session cookie, its authentication guard refuses a request of a form of another origin (D-135, D-136).
  - Round 26 answered two more open points. The rule for the session cookie includes `/api` and the public routes (D-136). If a store keeps personal data, the command handler of the erasure deletes this data (D-137).
  - D-22, D-27, D-34, D-42, D-48, D-49, D-52, D-53, D-62, D-82, D-84, D-85, D-86, D-120, D-121, D-128, D-129, and D-135 changed with the new decisions. D-37, D-44, D-80, and D-127 changed also.
  - New terms: store and view. The terms "Helper", "Migration", "Outside effect", "Self-test file", and "Web route" changed.
- Revision 12, 2026-12-22: the answers of round 27. The changes:
  - New decision D-141: the names of the routes, and the URL helpers `routePath()`, `route()`, and `redirect()` in `src/lib/routes.js`.
  - `redirect(location, headers)` of `src/lib/html.js` became `redirect(name, params, query, headers)` of `src/lib/routes.js`. Its first argument is the name of a route (D-136, D-141).
  - New layer rules: the constant `ROUTES_SYNTAX`, and the import of `#/lib/routes.js` in the rows `API routes`, `web routes`, and `view` (D-129, D-141). The row that `AGENTS.md` gives for the authentication guard also permits this import (D-135).
  - D-47, D-48, D-50, D-78, D-86, D-112, D-120, D-121, D-128, D-129, D-135, D-136, and D-140 changed with the new decision. Facts 36 and 37 are new.
  - New term: route name. The terms "Helper" and "Self-test file" changed.
- Revision 13, 2026-12-22: the answer of round 28. The changes:
  - One call in a routes file now declares a route: `router.get(named('users.show', '/users/:ulid'), getUserController)`. Before, each route also had a line in the table `ROUTES` of `src/lib/routes.js` (D-141).
  - `named()` replaced `routePath()` and the table `ROUTES`. The type check no longer finds a wrong route name (D-141).
  - The constant `ROUTES_SYNTAX` uses `named()` (D-129, D-141).
  - `test/lib/routes.test.js` does not use the example. Thus the recipe "remove the example" keeps it (D-86, D-141).
  - D-47, D-78, D-86, D-112, D-129, D-135, and D-141 changed. The term "Route name" and fact 36 changed also.
- Revision 14, 2026-12-22: the answers of round 29. The changes:
  - `README.md` has the new section "Why Morning Fire?". This section is an exception to the rule about Simplified Technical English (D-117).
  - D-117 changed.
- Revision 15, 2026-12-22: the answers of rounds 30 and 31. The changes:
  - `readModel(namespace, name)` and `store(namespace, name)` became `readModel(namespace, key)` and `store(namespace, key)`. The second argument is an object with the key. Both helpers get the name of the instance from the table `NAMES` of `src/lib/durableObjects.js`. In the kit, this table has no entry (D-62, D-139).
  - A store can also have one instance for each key. D-137 gives the rules for the key of a store.
  - The row `stub helpers` of `LAYERS` permits the import of `env` and a read-model binding, for the table `NAMES` (D-129, D-139). The owner did not change the message of the selector `readModelBinding`.
  - `test/lib/durableObjects.test.js` is new. The recipe "remove the example" keeps it (D-86).
  - Round 30 answered four open points: the key of a read model with a method `forget()`, the key of a store with personal data, a key with a value that changes, and the old data of a read model (D-137, D-139).
  - Round 31 selected the array `ENTRIES` for the entries of `NAMES` (D-139). With the JSDoc type on the `Map`, `tsc` refused the example of the recipe (fact 41).
  - D-62, D-86, D-112, D-129, D-135, D-137, and D-139 changed. Facts 38 to 41 are new.
  - New term: key of a read model or of a store.
- Revision 16, 2026-12-22: the answers of round 32. The changes:
  - The kit uses commit `f894881c2b5385a63cd171fca4cbe9d57f0a82a0` of durable-events (D-10). This commit removes `forget()`, the consumer method `forget()`, and the error code `AGGREGATE_FORGOTTEN`. The version in its `package.json` is still 0.5.0.
  - The recipe `erase-personal-data.md` and the rules for `forget()` are removed. A project selects its method for personal data before it stores the first event with personal data (D-73, D-112, D-137).
  - No error gets status 410 with the `code` `GONE` (D-43). Status 202 has only one meaning (D-44).
  - A `ConsumerError` always has an event. Thus the router tests make the error with a fake event (D-86, fact 32).
  - D-10, D-22, D-43, D-44, D-73, D-79, D-86, D-112, D-137, D-138, and D-139 changed. The term "Aggregate type" and facts 6, 7, 32, and 39 changed also.

The history of the project has its own numbers:

- Project revision 1, 2026-12-19: the first version of the project. The changes:
  - New section "Project: morning-fire-todo" with the web forms, the authentication, the two error codes, the layout, the todos, and the alias for `test/` (T-01 to T-06).
  - New terms: store, session, and API token.
- Project revision 2, 2026-12-21: the polishing of the project. The changes:
  - The self-test files moved from `lint-fixtures/` to `test/lint-fixtures/`.
  - New rules for the chain of an aggregate method and `save()`, for the helpers `readModel()` and `store()`, and for the views in `src/views/`. Revision 11 of the kit has these rules now (D-138 to D-140).
  - `layout(user, content)` of `src/lib/html.js` became `appLayout({ title, user }, content)` of `src/views/layouts/app.js` (T-04).
- Project revision 3, 2026-12-22: the update to revision 16 of the kit. Before, the project had revision 10. The changes:
  - The project decisions have the prefix `T-`. The table gives the old IDs:

    | Old ID of the project | New ID | Subject |
    | --- | --- | --- |
    | D-136 | D-136 and T-01 | the HTML forms of the kit, and the web pages of the project |
    | D-137 | D-137 and T-02 | the stores of the kit, and the authentication of the project |
    | D-138 | T-03 | the two error codes |
    | D-139 | T-04 | the layout |
    | D-140 | T-05 | the todos |
    | D-141 | T-06 | the alias `#test/` |
    | D-142 | D-138 | the chain of an aggregate method and `save()` |
    | D-143 | D-139 and T-07 | the stub helpers of the kit, and the instances of the project |
    | D-144 | D-140 | the views |

  - New decisions T-07 and T-08.
  - Each route has a name, and `route()` and `redirect()` make the URLs (D-141).
  - The authentication guard also examines the header `Origin` of the API requests and of the requests to the public routes (D-136, T-02).
  - The rows `authentication guard` and `command handler` permit only `src/lib/auth.js` and `src/lib/durableObjects.js` of the helpers. The row `authentication guard` also permits `src/lib/routes.js`. Before, these rows permitted each file of `src/lib/` (D-129, T-02).
  - No error gets status 410, because durable-events has no `forget()` now (D-43, T-08).
