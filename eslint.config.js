// The ESLint configuration (D-83). The ESLint rules are the rules of the ESLint configuration of
// Zeg, without zeg/library and zeg/markdown. The kit adds its own rules (D-83, D-84, D-129).
// Prettier sets the layout (see .prettierrc.json). ESLint finds code that is hard to read or that
// can be wrong.
import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// The files *.config.js run in Node.js. All other code runs in workerd.
const NODE_FILES = ['*.config.js'];

// The kit uses the classic zod API (D-32) and the Workers Vitest plugin (D-16). These patterns block each import from zod/* and from @cloudflare/vitest-pool-workers (D-84).
// They also block each import that starts with ../ and each import of the form ./folder/file.js. Use an import alias of the field "imports" of package.json for a file of another folder (D-127).
// Each block of a layer gives these patterns again (D-129).
const BASE_IMPORT_PATTERNS = [
  { group: ['zod/*'], message: 'Use the classic API from "zod" (D-32).' },
  {
    group: ['@cloudflare/vitest-pool-workers', '@cloudflare/vitest-pool-workers/*'],
    message: 'Use @cloudflare/vitest-plugin (D-16).',
  },
  {
    group: ['..', '../', '../*', './*/*'],
    message:
      'Use an import alias, for example "#/events/UserRegistered.js". Use "./" only for a file in the same folder (D-127).',
  },
];

// Six mistakes that only a test or a review found before (D-84). Each selector finds only the usual form of its mistake.
// The third selector contains the list of the error codes of the kit. When you add an error code, add it to this list (D-41).
// Each block of a layer gives these selectors again (D-129).
const BASE_SYNTAX = [
  {
    selector:
      ":not(MemberExpression[property.name='catch']) > CallExpression[callee.property.name='json'][callee.object.name=/^(request|req)$/]",
    message:
      'Write request.json().catch(() => null). Without it, a body that is not JSON gets status 500 (D-37).',
  },
  {
    selector:
      ":not(MemberExpression[property.name='uppercase']) > CallExpression[callee.property.name='ulid']:matches([callee.object.name='z'], [callee.object.callee.object.name='z'][callee.object.callee.property.name='string'])",
    message:
      'Write z.ulid().uppercase(). z.ulid() also accepts small letters, and the read model compares the bytes of the ULIDs (D-35).',
  },
  {
    selector:
      "CallExpression[callee.object.name='Object'][callee.property.name='assign'][arguments.0.type='NewExpression'] > ObjectExpression > Property[key.name='code'][value.type='Literal']:not([value.value=/^(NOT_FOUND|DOMAIN_RULE|UNAUTHENTICATED|INVALID_CREDENTIALS)$/])",
    message:
      'This code is not an error code of the kit (D-41). For an error code of durable-events in a test, use new DurableEventsError(code, text). To add an error code to the kit, add it to this selector.',
  },
  {
    selector: ":matches(ClassDeclaration, ClassExpression)[superClass.name='EventStore']",
    message: 'Do not write a subclass of EventStore. It can break the library (D-54).',
  },
  {
    selector: "MemberExpression[object.name=/^(vi|vitest)$/][property.name='resetModules']",
    message:
      'Do not use vi.resetModules or vitest.resetModules. A reset makes new class objects, and then instanceof fails (D-89).',
  },
  {
    selector: "CallExpression[callee.name='html']",
    message: 'Use html only as the tag of a template literal (D-128).',
  },
];

// ---------------------------------------------------------------------------------------------
// The layer rules (D-129). Each row of LAYERS is a layer: a kind of file in src/. A file of a
// layer imports only the modules of its row. The flow of a request is in AGENTS.md (D-27).
// ---------------------------------------------------------------------------------------------

// The self-test files of the layer rules are in this folder (D-129). Each block of a layer also
// applies to the same paths in this folder, for example test/lint-fixtures/src/index.js.
const FIXTURES = 'test/lint-fixtures';
const withFixtures = (glob) => [glob, `${FIXTURES}/${glob}`];

// Reads a JSONC file: JSON with comments and trailing commas (D-129). The first call of replace()
// removes a byte order mark, as Wrangler does. The second call removes the comments, and the third
// call removes the trailing commas. The last two calls keep each string. The path is relative to
// this file.
function readJsonc(file) {
  const text = readFileSync(fileURLToPath(new URL(file, import.meta.url).href), 'utf8')
    .replace(/^\uFEFF/, '')
    .replace(/("(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (match, string) => string ?? '')
    .replace(/("(?:\\.|[^"\\])*")|,(?=\s*[}\]])/g, (match, string) => string ?? '');
  return JSON.parse(text);
}

// The Durable Object bindings of wrangler.jsonc, also the bindings of each environment in the
// field env of wrangler.jsonc (D-129). The binding of a class with a name that ends in ReadModel is
// a read-model binding (D-50). The self-test files use the bindings SELF_TEST_READ_MODEL and
// SELF_TEST_EVENT_STORE. Thus they do not depend on the bindings of the project.
//
// The kit always has a binding of the class EventStore (D-61). If the reader finds none, ESLint
// stops. Thus an error of the reader cannot stop the selector for the binding of the event store.
const WRANGLER = readJsonc('./wrangler.jsonc');
const DURABLE_OBJECT_BINDINGS = [WRANGLER, ...Object.values(WRANGLER.env ?? {})].flatMap(
  (config) => config.durable_objects?.bindings ?? [],
);
const bindingsOf = (isClass) =>
  DURABLE_OBJECT_BINDINGS.filter((binding) => isClass(String(binding.class_name))).map(
    (binding) => binding.name,
  );
const EVENT_STORE_BINDINGS = bindingsOf((className) => className === 'EventStore');
if (EVENT_STORE_BINDINGS.length === 0) {
  throw new Error(
    'eslint.config.js found no binding of the class EventStore in wrangler.jsonc. Make sure that wrangler.jsonc has this binding (D-61, D-129).',
  );
}
EVENT_STORE_BINDINGS.push('SELF_TEST_EVENT_STORE');
const READ_MODEL_BINDINGS = [
  ...bindingsOf((className) => className.endsWith('ReadModel')),
  'SELF_TEST_READ_MODEL',
];

// A selector for each binding env.NAME with one of these names. The selectors envForm and
// envValueOf find the usual form of each other use of env. Thus a binding can have the same name as
// a class or a variable (D-84, D-129).
const bindingsSelector = (names) =>
  `MemberExpression[object.name='env'][computed=false][property.name=/^(?:${names.map((name) => name.replaceAll('$', '\\$')).join('|')})$/]`;

// An identifier with this name that is a value. An object key and a name after a dot are not
// values, for example env in { env: 'staging' } and in body.env (D-129).
const valueIdentifier = (name) =>
  `Identifier[name='${name}']:not(MemberExpression[computed=false] > .property):not(Property[computed=false][shorthand=false] > .key):not(PropertyDefinition[computed=false] > .key):not(MethodDefinition[computed=false] > .key)`;

// The selectors of each file in src/ (D-129). A row of LAYERS can remove a selector with `allow`.
const SRC_SYNTAX = {
  dynamicImport: {
    selector: 'ImportExpression',
    message:
      'Do not use a dynamic import() in src/. ESLint cannot compare it with the table LAYERS (D-129).',
  },
  glob: {
    selector: "MemberExpression[object.type='MetaProperty'][property.name='glob']",
    message: 'Use import.meta.glob only in the Worker entry (D-123, D-129).',
  },
  readModelBinding: {
    selector: bindingsSelector(READ_MODEL_BINDINGS),
    message:
      'Only a query handler and a projection use a read-model binding (D-21, D-23, D-124, D-129).',
  },
  eventStoreBinding: {
    selector: bindingsSelector(EVENT_STORE_BINDINGS),
    message: 'Only durable-events uses the binding of the event store (D-54, D-129).',
  },
  // env as a value, a new name of env in the import, and env[name] (D-26).
  envForm: {
    selector: [
      `${valueIdentifier('env')}:not(MemberExpression > .object):not(ImportSpecifier > *)`,
      "ImportSpecifier[imported.name='env']:not([local.name='env'])",
      "MemberExpression[object.name='env'][computed=true]",
    ].join(', '),
    message:
      'Use env only in the form env.NAME. Do not give env to a function or to a variable. Do not give env a new name (D-26, D-129).',
  },
  // env.valueOf() returns the object with all bindings (D-26).
  envValueOf: {
    selector: "MemberExpression[object.name='env'][property.name='valueOf']",
    message:
      'Do not use env.valueOf(). It returns the object with all bindings. Use env only in the form env.NAME (D-26, D-129).',
  },
  // Only the helpers of src/lib/durableObjects.js call getByName(). Thus each call gets a new stub
  // (D-62, D-139).
  getByName: {
    selector: "CallExpression[callee.property.name='getByName']",
    message:
      'Get a stub with readModel() or store() of src/lib/durableObjects.js. Only these helpers call getByName() (D-62, D-139).',
  },
};

// Only Zeg calls a handler. A controller or a reactor dispatches the message of the handler (D-25).
const NO_HANDLER_IMPORT = {
  regex: '^(?:#/(?:commands|queries)/|\\./)[^/]*Handler\\.js$',
  caseSensitive: true,
  message:
    'Do not import a handler. In a controller or a reactor, dispatch its message with command() or query() (D-25).',
};

// The Worker entry gives only the request to the router. Thus no controller gets a binding (D-26).
// itty-router gives each argument after the request to each function of the routers. Thus the
// Worker entry uses the router only in the form router.fetch(request), and it keeps the name
// router.
//
// fetch() has one parameter with the name request. scheduled() has one parameter or none. These
// rules also apply to a method or a field of a class. The default export has the form
// export default { ... }, without a getter or a setter for fetch or scheduled. The Worker entry
// does not use the object arguments. Thus it gets no binding from fetch() or scheduled()
// (D-26, D-129).
const HANDLER = (name) =>
  `:matches(Property, MethodDefinition, PropertyDefinition)[key.name='${name}']`;
const WORKER_ENTRY_SYNTAX = [
  {
    selector: [
      "CallExpression[callee.object.name='router'][callee.property.name='fetch']:not([arguments.length=1][arguments.0.name='request'])",
      "Identifier[name='router']:not(ImportSpecifier > *):not(CallExpression[callee.property.name='fetch'] > MemberExpression.callee > Identifier.object)",
      "ImportSpecifier[imported.name='router']:not([local.name='router'])",
    ].join(', '),
    message:
      'Use the router only in the form router.fetch(request). Thus no controller gets a binding (D-26, D-129).',
  },
  {
    selector: [
      `${HANDLER('fetch')} > :function[params.length>1]`,
      `${HANDLER('fetch')} > :function > :nth-child(1):not(Identifier[name='request'])`,
      `${HANDLER('scheduled')} > :function[params.length>1]`,
      `${HANDLER('scheduled')} > :function > RestElement`,
    ].join(', '),
    message:
      'fetch() of the Worker entry has one parameter with the name request. scheduled() has one parameter or none (D-26, D-129).',
  },
  {
    // A module has only one default export. Thus the self-test file has no line for the form
    // export { worker as default } (D-129).
    selector: [
      'ExportDefaultDeclaration > :not(ObjectExpression)',
      "ExportSpecifier[exported.name='default']",
      ':matches(Property, MethodDefinition)[key.name=/^(?:fetch|scheduled)$/][kind=/^(?:get|set)$/]',
    ].join(', '),
    message:
      'Use only the form export default { ... } for the default export of the Worker entry. Do not give it a getter or a setter for fetch or scheduled (D-26, D-129).',
  },
  {
    selector: valueIdentifier('arguments'),
    message:
      'The Worker entry does not use the object arguments. Thus it gets no binding from fetch() or scheduled() (D-26, D-129).',
  },
];

// A routes file gives each route its name and its path with named() of src/lib/routes.js. The
// selector finds each other first argument in a call of a method of the router, also in a chain
// (D-141).
const ROUTES_SYNTAX = [
  {
    selector:
      "CallExpression[callee.property.name=/^(?:all|delete|get|head|options|patch|post|put)$/]:not([arguments.0.callee.name='named'])",
    message:
      "Give a route its name and its path with named() of src/lib/routes.js, for example router.get(named('users.show', '/users/:ulid'), getUserController) (D-141).",
  },
];

// A call of command() or query() (D-135).
const DISPATCH = 'CallExpression[callee.name=/^(command|query)$/]';

// A controller and the router make no HTML. They give the data of a page to a page view of
// src/views/pages/. Thus they do not import the tag html or raw() of src/lib/html.js (D-140).
const NO_HTML_SYNTAX = [
  {
    selector:
      "ImportDeclaration[source.value='#/lib/html.js'] > :matches(ImportSpecifier[imported.name=/^(?:html|raw)$/], ImportNamespaceSpecifier)",
    message:
      'A controller and the router make no HTML. Give the data of the page to a page view of src/views/pages/ (D-140).',
  },
];

// A controller dispatches one kind of message: command() for a write, or query() for a read. It
// calls no second controller. It dispatches only in a controller function with export in its
// declaration. The name of a controller ends in Controller (D-47). A controller gets only the
// request (D-26, D-48, D-135).
const CONTROLLER_SYNTAX = [
  {
    selector:
      ":function:has(CallExpression[callee.name='command']) CallExpression[callee.name='query']",
    message:
      'A controller calls command() or query(), not both. Put authentication into the authentication guard (D-21, D-135).',
  },
  {
    selector: 'CallExpression[callee.name=/Controller$/]',
    message: 'A controller does not call a second controller (D-135).',
  },
  {
    selector: [
      `Program > :not(ExportNamedDeclaration, ExportDefaultDeclaration) ${DISPATCH}`,
      `ExportNamedDeclaration > FunctionDeclaration:not([id.name=/Controller$/]) ${DISPATCH}`,
      `ExportNamedDeclaration > VariableDeclaration > VariableDeclarator:not([id.name=/Controller$/]) ${DISPATCH}`,
      `ExportNamedDeclaration > VariableDeclaration > VariableDeclarator > :not(ArrowFunctionExpression, FunctionExpression) ${DISPATCH}`,
      `ExportNamedDeclaration > ClassDeclaration ${DISPATCH}`,
      `ExportDefaultDeclaration ${DISPATCH}`,
    ].join(', '),
    message:
      'Call command() and query() only in a controller function with export in its declaration. Its name ends in Controller (D-47, D-48, D-135).',
  },
  {
    selector:
      "ImportSpecifier[imported.name='command']:not([local.name='command']), ImportSpecifier[imported.name='query']:not([local.name='query'])",
    message: 'Do not rename command or query (D-135).',
  },
  {
    selector: [
      'ExportNamedDeclaration > FunctionDeclaration[params.length>1]',
      'ExportNamedDeclaration > VariableDeclaration > VariableDeclarator > :matches(ArrowFunctionExpression, FunctionExpression)[params.length>1]',
      'ExportNamedDeclaration > FunctionDeclaration > RestElement',
      'ExportNamedDeclaration > VariableDeclaration > VariableDeclarator > :matches(ArrowFunctionExpression, FunctionExpression) > RestElement',
    ].join(', '),
    message: 'A controller has one parameter: the request (D-26, D-135).',
  },
  ...NO_HTML_SYNTAX,
];

// A command handler loads or starts one aggregate (D-22). A reactor dispatches a second command
// for a second aggregate (D-24).
const COMMAND_HANDLER_SYNTAX = [
  {
    selector:
      'ImportDeclaration[source.value=/^#\\/aggregates\\//] ~ ImportDeclaration[source.value=/^#\\/aggregates\\//]',
    message:
      'A command handler imports one aggregate. A reactor dispatches a second command for a second aggregate (D-22, D-24, D-129).',
  },
];

// An aggregate is synchronous, and it has no bindings. Thus an aggregate cannot use the result of
// a call to a read model or to a service (D-134).
const AGGREGATE_SYNTAX = [
  {
    selector: ':function[async=true]',
    message: 'An aggregate has no async function. The command handler calls save() (D-52, D-134).',
  },
  {
    selector: ':matches(AwaitExpression, ForOfStatement[await=true])',
    message: 'An aggregate does not wait for a promise (D-134).',
  },
  {
    selector: 'CallExpression[callee.property.name=/^(then|catch|finally)$/]',
    message: 'An aggregate does not use a promise (D-134).',
  },
  {
    selector: "CallExpression[callee.object.type='ThisExpression'][callee.property.name='save']",
    message: 'The command handler calls save(), not the aggregate (D-22, D-52).',
  },
];
const IO_GLOBALS = ['fetch', 'Promise', 'WebSocket', 'caches', 'setTimeout', 'setInterval'].map(
  (name) => ({ name, message: 'An aggregate does no input and no output (D-134).' }),
);

// A read-model class keeps only its own read model. It uses no binding (D-25). The constructor
// has the parameters ctx and env, and it gives env only to super(). The row does not use the
// selector envForm. Thus the constructor can give env to super(). The selectors below find the
// usual form of each other use of env, of ctx.exports, and of the object arguments (D-84, D-129).
//
// A read-model file contains only the read-model class. For other code, use a function in the same
// file. Thus the selectors of the constructor examine each class of the file. They find a second
// class only by the parameters of its constructor. For a second class without a constructor, or
// with constructor(), constructor(ctx), or constructor(ctx, env), this rule stays a written rule
// (D-129).
const READ_MODEL_SYNTAX = [
  {
    selector: [
      "MethodDefinition[kind='constructor'] > FunctionExpression[params.length>2]",
      "MethodDefinition[kind='constructor'] > FunctionExpression > :nth-child(1):not(Identifier[name='ctx'])",
      "MethodDefinition[kind='constructor'] > FunctionExpression > :nth-child(2):not(Identifier[name='env'])",
    ].join(', '),
    message:
      'A read-model file contains only the read-model class. The constructor of this class has the parameters ctx and env (D-25, D-129).',
  },
  {
    selector: [
      "MemberExpression[object.type='ThisExpression'][property.name='env']",
      "MemberExpression[object.name='env']",
      "MemberExpression[property.name='exports']:matches([object.name='ctx'], [object.type='MemberExpression'][object.object.type='ThisExpression'][object.property.name='ctx'])",
      "VariableDeclarator:matches([init.name='ctx'], [init.type='MemberExpression'][init.object.type='ThisExpression'][init.property.name='ctx']) > ObjectPattern.id > Property[key.name='exports']",
      "VariableDeclarator[init.type='ThisExpression'] > ObjectPattern.id > Property[key.name='ctx'] > ObjectPattern.value > Property[key.name='exports']",
    ].join(', '),
    message:
      'A read-model class does not use env, this.env, or ctx.exports. It keeps only its own read model (D-25, D-129).',
  },
  {
    selector:
      "Identifier[name='env']:not(MemberExpression > .object):not(MemberExpression > .property):not(ImportSpecifier > *):not(ObjectExpression > Property[computed=false][shorthand=false] > .key):not(MethodDefinition[kind='constructor'] > FunctionExpression > .params):not(CallExpression[callee.type='Super'] > .arguments)",
    message: 'A read-model class gives env only to super(), in its constructor (D-25, D-129).',
  },
  {
    selector: valueIdentifier('arguments'),
    message:
      'A read-model class does not use the object arguments. In the constructor, this object contains env (D-25, D-129).',
  },
];

// The table LAYERS (D-129). `imports` gives the files of src/ that the layer can import.
// `packages` gives the names that the layer can import from each package. Each other import is an
// error. A new kind of file in src/ needs a new row. A new package needs a change of the row of its
// layer.
//
// The person decides each change of the code of the layer rules (D-129). This code is the table
// LAYERS, each constant that a row uses, and each function and each block that makes the layer
// rules. A new error code in BASE_SYNTAX is the exception (D-41). The kit has no row for the
// authentication guard and no row for the admin controllers. AGENTS.md and README.md give these
// rows (D-135). Revision 11 added the rows store, stub helpers, and view, the selector getByName,
// and NO_HTML_SYNTAX (D-137, D-139, D-140). Revision 12 added ROUTES_SYNTAX, and the import of
// src/lib/routes.js in the rows API routes, web routes, and view (D-141). Revision 13 changed
// ROUTES_SYNTAX from routePath() to named() (D-141). Revision 15 changed the row stub helpers for
// the table NAMES (D-139). The project added the row authentication guard, the import of
// src/http/guards/ in the row router, and the import of src/lib/auth.js in the row command handler
// (T-02).
const LAYERS = [
  // The Worker entry exports each Durable Object class: the read-model classes and the stores
  // (D-61, D-137).
  {
    name: 'Worker entry',
    files: ['src/index.js'],
    imports: ['#/http/router.js', '#/middleware/*.js', '#/read-models/*.js', '#/stores/*.js'],
    packages: {
      '@otar/zeg': ['Zeg'],
      'durable-events': ['ConsumerError', 'EventStore', 'redeliver', 'setupDurableEvents', 'stats'],
    },
    allow: ['glob'],
    syntax: WORKER_ENTRY_SYNTAX,
  },
  // The router returns each error page with the page view errorPage() of src/views/pages/. The
  // router makes no HTML (D-42, D-140). It runs the authentication guard before each route (D-135).
  {
    name: 'router',
    files: ['src/http/router.js'],
    imports: ['#/http/guards/*.js', '#/http/routes/*.js', '#/lib/*.js', '#/views/pages/*.js'],
    packages: {
      'durable-events': ['ConcurrencyError', 'ConsumerError'],
      'itty-router': ['Router'],
      zod: ['ZodError'],
    },
    syntax: NO_HTML_SYNTAX,
  },
  // A routes file gives each route its name and its path with named() of src/lib/routes.js (D-47,
  // D-141).
  {
    name: 'API routes',
    files: ['src/http/routes/api.js'],
    imports: ['#/http/controllers/api/*.js', '#/lib/routes.js'],
    syntax: ROUTES_SYNTAX,
  },
  {
    name: 'web routes',
    files: ['src/http/routes/web.js'],
    imports: ['#/http/controllers/web/*.js', '#/lib/routes.js'],
    syntax: ROUTES_SYNTAX,
  },
  // A web controller gives the data of a page to a page view of src/views/pages/. It imports no
  // layout, no partial, and no tag html (D-140).
  {
    name: 'controller',
    files: ['src/http/controllers/api/*.js', 'src/http/controllers/web/*.js'],
    imports: ['#/commands/*.js', '#/queries/*.js', '#/lib/*.js', '#/views/pages/*.js'],
    packages: {
      '@otar/zeg': ['command', 'query'],
      'durable-events': ['isUlid', 'ulid'],
      zod: ['z'],
    },
    syntax: CONTROLLER_SYNTAX,
  },
  {
    name: 'message',
    files: ['src/commands/*.js', 'src/queries/*.js'],
    ignores: ['src/commands/*Handler.js', 'src/queries/*Handler.js'],
  },
  // A command handler can use each binding except a read-model binding and the binding of the
  // event store. It can also call fetch(). It imports one aggregate (D-22, D-129). It gets the stub
  // of a store with store() of src/lib/durableObjects.js (D-137, D-139). It hashes and verifies a
  // password with the helpers of src/lib/auth.js (T-02).
  {
    name: 'command handler',
    files: ['src/commands/*Handler.js'],
    imports: ['#/aggregates/*.js', '#/lib/auth.js', '#/lib/durableObjects.js'],
    packages: { 'cloudflare:workers': ['env'], 'durable-events': ['ConcurrencyError'] },
    syntax: COMMAND_HANDLER_SYNTAX,
  },
  // A query handler gets the stub of a read model with readModel() of src/lib/durableObjects.js
  // (D-62, D-139).
  {
    name: 'query handler',
    files: ['src/queries/*Handler.js'],
    imports: ['#/lib/durableObjects.js'],
    packages: { 'cloudflare:workers': ['env'] },
    allow: ['readModelBinding'],
  },
  {
    name: 'aggregate',
    files: ['src/aggregates/*.js'],
    imports: ['#/events/*.js'],
    packages: { 'durable-events': ['AggregateRoot'] },
    syntax: AGGREGATE_SYNTAX,
    globals: IO_GLOBALS,
  },
  { name: 'event', files: ['src/events/*.js'] },
  // A projection gets the stub of its read model with readModel() of src/lib/durableObjects.js
  // (D-62, D-139).
  {
    name: 'projection',
    files: ['src/consumers/projections/*.js'],
    imports: ['#/events/*.js', '#/lib/durableObjects.js'],
    packages: { 'cloudflare:workers': ['env'], 'durable-events': ['EventConsumer'] },
    allow: ['readModelBinding'],
  },
  {
    name: 'reactor',
    files: ['src/consumers/reactors/*.js'],
    imports: ['#/commands/*.js', '#/events/*.js'],
    packages: { '@otar/zeg': ['command'], 'durable-events': ['ConsumerError', 'EventConsumer'] },
  },
  {
    name: 'read-model class',
    files: ['src/read-models/*.js'],
    packages: { 'cloudflare:workers': ['DurableObject'], 'durable-migrations': ['runMigrations'] },
    allow: ['envForm'],
    syntax: READ_MODEL_SYNTAX,
  },
  // A store keeps data that must not be in an event, for example password hashes (D-137). It is a
  // SQLite Durable Object, as a read-model class is. Thus it has the rules of a read-model class.
  // Only the command handlers, the authentication guard of a project, and the table NAMES of
  // src/lib/durableObjects.js use its binding (D-135, D-139). ESLint does not find a use in a query
  // handler or in a projection (D-129).
  {
    name: 'store',
    files: ['src/stores/*.js'],
    packages: { 'cloudflare:workers': ['DurableObject'], 'durable-migrations': ['runMigrations'] },
    allow: ['envForm'],
    syntax: READ_MODEL_SYNTAX,
  },
  // The authentication guard runs in the option before of the API router and of the web router. It
  // gets the stub of the store with store(), and the paths of the public routes with route(). It
  // hashes a token and reads the session cookie with the helpers of src/lib/auth.js. It does not
  // dispatch, and it uses no read-model binding (D-135, D-139, D-141, T-02).
  {
    name: 'authentication guard',
    files: ['src/http/guards/*.js'],
    imports: ['#/lib/auth.js', '#/lib/durableObjects.js', '#/lib/routes.js'],
    packages: { 'cloudflare:workers': ['env'] },
  },
  {
    name: 'Zeg middleware',
    files: ['src/middleware/*.js'],
    packages: { 'cloudflare:workers': ['tracing', 'waitUntil'] },
  },
  // The stub helpers of src/lib/durableObjects.js have their own row (D-139).
  { name: 'helper', files: ['src/lib/*.js'], ignores: ['src/lib/durableObjects.js'] },
  // Only the helpers readModel() and store() call getByName(). Thus each call gets a new stub
  // (D-62, D-139). The table NAMES of this file uses the bindings of the read models and of the
  // stores with one instance for each key (D-139).
  {
    name: 'stub helpers',
    files: ['src/lib/durableObjects.js'],
    packages: { 'cloudflare:workers': ['env'] },
    allow: ['getByName', 'readModelBinding'],
  },
  // A view makes the HTML of a layout, a page, or a partial (D-140). It gets all data in its
  // arguments. Thus it imports only src/lib/html.js, src/lib/routes.js, and other views. It makes
  // the URL of a link or of a form with route() of src/lib/routes.js (D-141). It does not dispatch,
  // and it uses no binding.
  {
    name: 'view',
    files: ['src/views/*/*.js'],
    imports: ['#/lib/html.js', '#/lib/routes.js', '#/views/*/*.js'],
  },
];

// Changes an import path of LAYERS into a regular expression (D-129). "*" is one part of a name.
const toRegex = (path) => path.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replaceAll('*', '[^/]+');

// Makes the block of the layer of one row (D-129). A later block replaces the options of an
// earlier block for the same rule. Thus each block gives the base patterns and the base selectors
// again.
/** @returns {import('eslint').Linter.Config} */
function layerBlock({
  name,
  files,
  ignores = [],
  imports = [],
  packages = {},
  allow = [],
  syntax = [],
  globals: restrictedGlobals = [],
}) {
  const can = [
    ...Object.entries(packages).map(([source, names]) => `${source} (${names.join(', ')})`),
    ...imports,
  ];
  const message = `A file of the layer "${name}" can import ${can.length > 0 ? `only: ${can.join(', ')}` : 'no module'}. See the table LAYERS in eslint.config.js (D-129).`;
  const allowed = [...imports, ...Object.keys(packages)].map(toRegex).join('|');
  return {
    name: `kit/layer/${name}`,
    files: files.flatMap(withFixtures),
    ignores: ignores.flatMap(withFixtures),
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: Object.entries(packages).map(([source, names]) => ({
            name: source,
            allowImportNames: names,
            message,
          })),
          patterns: [
            ...BASE_IMPORT_PATTERNS,
            NO_HANDLER_IMPORT,
            { regex: `^(?!(?:${allowed})$)`, caseSensitive: true, message },
          ],
        },
      ],
      'no-restricted-syntax': [
        'error',
        ...BASE_SYNTAX,
        ...Object.keys(SRC_SYNTAX)
          .filter((key) => !allow.includes(key))
          .map((key) => SRC_SYNTAX[key]),
        ...syntax,
      ],
      'no-restricted-globals': ['error', { globals: restrictedGlobals, checkGlobalObject: true }],
    },
  };
}

export default defineConfig([
  // ESLint ignores node_modules/ by default. The tools of the kit write the files in coverage/, dist/, and .wrangler/.
  globalIgnores(['coverage/', 'dist/', '.wrangler/']),

  {
    name: 'kit/javascript',
    files: ['**/*.js'],
    extends: [js.configs.recommended],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: {
      // Braces for the body of each if, else, for, while, and do statement
      curly: ['error', 'all'],
      // Readability
      'no-nested-ternary': 'error',
      'no-else-return': ['error', { allowElseIf: false }],
      'no-lonely-if': 'error',
      'no-unneeded-ternary': 'error',
      'no-implicit-coercion': 'error',
      'no-multi-assign': 'error',
      'no-sequences': 'error',
      'no-param-reassign': 'error',
      'one-var': ['error', 'never'],
      'prefer-const': 'error',
      'no-var': 'error',
      'object-shorthand': ['error', 'always'],
      'prefer-template': 'error',
      'prefer-arrow-callback': 'error',
      'dot-notation': 'error',
      yoda: 'error',
      'max-params': ['error', 4],
      // Code that can be wrong
      eqeqeq: ['error', 'always'],
      'consistent-return': 'error',
      'no-throw-literal': 'error',
      'prefer-promise-reject-errors': 'error',
      'no-unused-expressions': 'error',
      'no-useless-return': 'error',
      'no-useless-concat': 'error',
      'no-useless-rename': 'error',
      'no-undef-init': 'error',
      'no-lone-blocks': 'error',
      'prefer-object-has-own': 'error',
      // Two migrations with the same name: JavaScript keeps only the last one (D-83).
      'no-dupe-keys': 'error',
      // Sorted object keys in the object literal of the migrations change the order of the migrations (D-83).
      'sort-keys': 'off',
      // The import rules of all files (D-84). Each block of a layer gives these patterns again.
      'no-restricted-imports': ['error', { patterns: BASE_IMPORT_PATTERNS }],
      // The six mistakes of D-84. Each block of a layer gives these selectors again.
      'no-restricted-syntax': ['error', ...BASE_SYNTAX],
    },
  },

  // A file in src/ that is in no row of LAYERS (D-129). Each block of a layer replaces this rule.
  {
    name: 'kit/layer/none',
    files: withFixtures('src/**/*.js'),
    rules: {
      'no-restricted-syntax': [
        'error',
        ...BASE_SYNTAX,
        {
          selector: 'Program',
          message:
            'This file is in no row of the table LAYERS in eslint.config.js. Put it at a path that the files of a row match. A new kind of file needs a new row (D-120, D-129).',
        },
      ],
    },
  },
  ...LAYERS.map(layerBlock),
  // A self-test file imports modules that it does not use (D-129).
  {
    name: 'kit/layer/self-test',
    files: [`${FIXTURES}/**/*.js`],
    rules: { 'no-unused-vars': 'off' },
  },
  // ESLint ignores each inline configuration comment in src/, for example /* eslint-disable */. It
  // reports a warning for each such comment, and the warning makes the script lint fail (D-129).
  {
    name: 'kit/no-inline-config',
    files: ['src/**/*.js'],
    linterOptions: { noInlineConfig: true },
  },

  // Code that runs in workerd: the Worker and the tests
  {
    name: 'kit/globals-worker',
    files: ['**/*.js'],
    ignores: NODE_FILES,
    languageOptions: { globals: globals.serviceworker },
  },
  {
    name: 'kit/globals-node',
    files: NODE_FILES,
    languageOptions: { globals: globals.nodeBuiltin },
  },
]);
