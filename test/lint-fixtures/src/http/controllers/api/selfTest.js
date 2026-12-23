// A self-test file of the layer rules (D-129). See test/lint-fixtures/src/aggregates/.
import { command, query } from '@otar/zeg';
import { isUlid, ulid } from 'durable-events';
import { z } from 'zod';
import RegisterUser from '#/commands/RegisterUser.js';
import { readModel } from '#/lib/durableObjects.js';
import { htmlPage } from '#/lib/html.js';
import { redirect } from '#/lib/routes.js';
import GetUser from '#/queries/GetUser.js';
import ListUsers from '#/queries/ListUsers.js';
import { userPage } from '#/views/pages/user.js';
// eslint-disable-next-line no-restricted-syntax -- a controller makes no HTML. It uses a page view (D-140)
import { html } from '#/lib/html.js';
// eslint-disable-next-line no-restricted-imports -- a controller loads no aggregate (D-21)
import UserAggregateRoot from '#/aggregates/UserAggregateRoot.js';
// eslint-disable-next-line no-restricted-imports -- a controller imports no handler (D-25)
import RegisterUserHandler from '#/commands/RegisterUserHandler.js';
// eslint-disable-next-line no-restricted-imports -- a controller imports no handler (D-25)
import GetUserHandler from '#/queries/GetUserHandler.js';
// eslint-disable-next-line no-restricted-imports -- only the Worker entry calls Zeg() (D-126)
import { Zeg } from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- the table gives no env to a controller (D-129)
import { env } from 'cloudflare:workers';
// eslint-disable-next-line no-restricted-imports -- only isUlid and ulid come from durable-events (D-129)
import { redeliver } from 'durable-events';
// eslint-disable-next-line no-restricted-imports -- a controller imports no read-model class (D-129)
import { UsersReadModel } from '#/read-models/UsersReadModel.js';
// eslint-disable-next-line no-restricted-imports -- a controller imports no second controller file (D-129)
import { other } from './other.js';
// eslint-disable-next-line no-restricted-imports -- a controller imports no event (D-129)
import UserRegistered from '#/events/UserRegistered.js';
// eslint-disable-next-line no-restricted-imports -- a namespace import hides the names (D-129)
import * as zeg from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- the import alias is necessary (D-127), and the row does not permit this path (D-129)
import ChangeUserEmail from '../../../commands/ChangeUserEmail.js';
// eslint-disable-next-line no-restricted-imports -- the table does not name this package (D-129)
import { Resend } from 'resend';
// eslint-disable-next-line no-restricted-imports -- a controller imports no test module (D-129)
import { vi } from 'vitest';
// eslint-disable-next-line no-restricted-syntax -- do not rename command or query (D-135)
import { query as ask } from '@otar/zeg';
// eslint-disable-next-line no-restricted-syntax -- do not rename command or query (D-135)
import { command as send } from '@otar/zeg';

// A controller for a write calls only command() (D-135). This form is correct.
export async function registerController(request) {
  const body = z.object({ email: z.email() }).parse(await request.json().catch(() => null));
  const userUlid = ulid();
  await command(new RegisterUser({ userUlid, email: body.email }));
  return Response.json({ ulid: userUlid }, { status: 201 });
}

// A controller for a read calls only query(). It can select one of two queries (D-46). This form
// is correct.
export async function listController(request) {
  const { after } = z.object({ after: z.ulid().uppercase().optional() }).parse(request.query);
  if (after === undefined) {
    return Response.json(await query(new ListUsers({ limit: 20 })));
  }
  return Response.json(await query(new ListUsers({ limit: 20, after })));
}

// A web controller with an arrow function (D-47, D-135). This form is correct.
export const pageController = async (request) => {
  const user = await query(new GetUser({ userUlid: request.params.ulid }));
  return htmlPage(userPage({ email: user.email }));
};

// A web controller for a change returns a redirect to a route (D-136, D-141). This form is correct.
export async function redirectController(request) {
  await command(new RegisterUser({ userUlid: request.params.ulid, email: 'a@example.com' }));
  return redirect('users.show', { ulid: request.params.ulid });
}

// A pre-check in a controller: query() before command() (D-135).
export async function preCheckController(request) {
  const body = z.object({ email: z.email() }).parse(await request.json().catch(() => null));
  // eslint-disable-next-line no-restricted-syntax -- a controller calls command() or query(), not both (D-21, D-135)
  const user = await query(new GetUser({ userUlid: body.email }));
  await command(new RegisterUser({ userUlid: ulid(), email: user.email }));
  return new Response(null, { status: 204 });
}

// The same two calls in the other order, in an arrow function (D-135).
export const afterController = async (request) => {
  await command(new RegisterUser({ userUlid: ulid(), email: 'a@example.com' }));
  // eslint-disable-next-line no-restricted-syntax -- a controller calls command() or query(), not both (D-21, D-135)
  return Response.json(await query(new GetUser({ userUlid: request.params.ulid })));
};

// The same two calls in a function expression (D-135).
export const expressionController = async function (request) {
  await command(new RegisterUser({ userUlid: ulid(), email: 'a@example.com' }));
  // eslint-disable-next-line no-restricted-syntax -- a controller calls command() or query(), not both (D-21, D-135)
  return Response.json(await query(new GetUser({ userUlid: request.params.ulid })));
};

// A controller does not call a second controller (D-135). Here, the second controller calls query().
// Thus this controller calls command() and query().
export async function changeController(request) {
  await command(new RegisterUser({ userUlid: ulid(), email: 'a@example.com' }));
  // eslint-disable-next-line no-restricted-syntax -- a controller does not call a second controller (D-135)
  return pageController(request);
}

// Local functions that dispatch (D-48, D-135).
async function getUser(userUlid) {
  // eslint-disable-next-line no-restricted-syntax -- dispatch only in a controller function with export in its declaration (D-47, D-48, D-135)
  return query(new GetUser({ userUlid }));
}

async function register(email) {
  // eslint-disable-next-line no-restricted-syntax -- dispatch only in a controller function with export in its declaration (D-47, D-48, D-135)
  await command(new RegisterUser({ userUlid: ulid(), email }));
}

const listUsers = async () => {
  // eslint-disable-next-line no-restricted-syntax -- dispatch only in a controller function with export in its declaration (D-47, D-48, D-135)
  return query(new ListUsers({ limit: 20 }));
};

// Exported functions that dispatch. The name of a controller ends in Controller (D-47, D-135).
export async function getUserHelper(request) {
  // eslint-disable-next-line no-restricted-syntax -- dispatch only in a controller function with export in its declaration (D-47, D-48, D-135)
  return Response.json(await query(new GetUser({ userUlid: request.params.ulid })));
}

export const listHelper = async (request) => {
  // eslint-disable-next-line no-restricted-syntax -- dispatch only in a controller function with export in its declaration (D-47, D-48, D-135)
  return Response.json(await query(new ListUsers({ limit: 20 })));
};

export async function getUserControllerHelper(request) {
  // eslint-disable-next-line no-restricted-syntax -- dispatch only in a controller function with export in its declaration (D-47, D-48, D-135)
  return Response.json(await query(new GetUser({ userUlid: request.params.ulid })));
}

// A value with a name that ends in Controller is a function, not an object (D-135).
export const usersController = {
  async get(request) {
    // eslint-disable-next-line no-restricted-syntax -- a controller is a function, not an object (D-47, D-48, D-135)
    return Response.json(await query(new GetUser({ userUlid: request.params.ulid })));
  },
};

export class UserController {
  static async get(request) {
    // eslint-disable-next-line no-restricted-syntax -- dispatch only in a controller function with export in its declaration (D-47, D-48, D-135)
    return Response.json(await query(new GetUser({ userUlid: request.params.ulid })));
  }
}

export default async function (request) {
  // eslint-disable-next-line no-restricted-syntax -- dispatch only in a controller function with export in its declaration (D-47, D-48, D-135)
  return Response.json(await query(new GetUser({ userUlid: request.params.ulid })));
}

// eslint-disable-next-line no-restricted-syntax -- a controller has one parameter: the request (D-26, D-135)
export async function bindingsController(request, bindings) {
  return Response.json(await query(new GetUser({ userUlid: request.params.ulid })));
}

// eslint-disable-next-line no-restricted-syntax -- a controller has one parameter: the request (D-26, D-135)
export const arrowController = (request, bindings) => new Response(null, { status: 204 });

// eslint-disable-next-line no-restricted-syntax -- a controller has one parameter: the request (D-26, D-135)
export const expressionParamsController = function (request, bindings) {
  return new Response(null, { status: 204 });
};

// eslint-disable-next-line no-restricted-syntax -- a controller has one parameter: the request (D-26, D-135)
export async function restController(...args) {
  return new Response(null, { status: 204 });
}

// eslint-disable-next-line no-restricted-syntax -- a controller has one parameter: the request (D-26, D-135)
export const restArrowController = (...args) => new Response(null, { status: 204 });

// A field with the name env is not the bindings. These forms are correct (D-26, D-129).
export async function envFieldController(request) {
  const body = z
    .object({ email: z.email(), env: z.enum(['staging', 'production']) })
    .parse(await request.json().catch(() => null));
  await command(new RegisterUser({ userUlid: ulid(), email: body.email, env: body.env }));
  return new Response(null, { status: 204 });
}

// A controller reads no read model (D-21). It uses no binding and no dynamic import (D-129).
export async function readModelController(request) {
  // eslint-disable-next-line no-restricted-syntax -- no read-model binding in a controller (D-21, D-23, D-124, D-129)
  const stub = readModel(env.SELF_TEST_READ_MODEL);
  return Response.json(await stub.getUser(request.params.ulid));
}

export async function bindingsFormsController(request) {
  // eslint-disable-next-line no-restricted-syntax -- only durable-events uses the binding of the event store (D-54)
  const eventStore = env.SELF_TEST_EVENT_STORE;
  // eslint-disable-next-line no-restricted-syntax -- env only in the form env.NAME (D-26, D-129)
  const bindings = env;
  // eslint-disable-next-line no-restricted-syntax -- no dynamic import() in src/ (D-129)
  await import('#/queries/GetUser.js');
  // eslint-disable-next-line no-restricted-syntax -- import.meta.glob is only for the Worker entry (D-123, D-129)
  import.meta.glob('#/queries/*.js', { eager: true });
  return new Response(null, { status: 204 });
}

// Five mistakes of D-84 in a file of src/. Each block of a layer gives the selectors again. The
// Worker entry self-test file has the sixth mistake.
export async function mistakesController(request) {
  // eslint-disable-next-line no-restricted-syntax -- request.json() without catch() (D-37)
  const body = await request.json();
  // eslint-disable-next-line no-restricted-syntax -- z.ulid() without uppercase() (D-35)
  const schema = z.object({ after: z.ulid() });
  // eslint-disable-next-line no-restricted-syntax -- html() as a function (D-128)
  const page = html('<p>text</p>');
  // eslint-disable-next-line no-restricted-syntax -- vi.resetModules (D-89)
  vi.resetModules();
  // eslint-disable-next-line no-restricted-syntax -- an unknown error code (D-41)
  throw Object.assign(new Error('Text.'), { code: 'NOT_FUOND' });
}
