// The web controllers of the users: sign up, log in, log out, and the account page (D-47, D-136,
// T-02). A web controller returns a page view of src/views/pages/ with htmlPage(), or a redirect
// with status 303 (D-48, D-140). The authentication guard put the user of the session on the
// request. A controller puts the ULID of this user into the message (D-114).
import { command, query } from '@otar/zeg';
import { ulid } from 'durable-events';
import { z } from 'zod';
import CreateApiToken from '#/commands/CreateApiToken.js';
import EndSession from '#/commands/EndSession.js';
import RegisterUser from '#/commands/RegisterUser.js';
import RevokeApiToken from '#/commands/RevokeApiToken.js';
import StartSession from '#/commands/StartSession.js';
import { expiredSessionCookie, hashToken, newToken, sessionCookie } from '#/lib/auth.js';
import { htmlPage } from '#/lib/html.js';
import { redirect } from '#/lib/routes.js';
import GetUser from '#/queries/GetUser.js';
import { accountPage } from '#/views/pages/account.js';
import { apiTokenPage } from '#/views/pages/apiToken.js';
import { logInPage } from '#/views/pages/logIn.js';
import { signUpPage } from '#/views/pages/signUp.js';

// Sends the browser to the todos: GET / (T-01). The guard sends a browser without a session to
// the page to log in.
export function homeController() {
  return redirect('todos.index');
}

// Returns the page with the form to sign up: GET /signup. The view signUpPage() makes the page
// (D-140).
export function signUpFormController(request) {
  return htmlPage(signUpPage({ user: request.user }));
}

// Registers a user: POST /signup (D-136). The controller makes the ULID of the new user (D-34).
// Then the browser gets the page to log in. An email address that an account has already gets
// status 409.
export async function registerUserController(request) {
  // A body that is not a form becomes null. Then zod refuses it, and the response gets status 400
  // (D-37, D-136).
  const { email, password } = z
    .object({ email: z.email().max(254), password: z.string().min(8).max(200) })
    .parse(
      await request
        .formData()
        .then((form) => Object.fromEntries(form))
        .catch(() => null),
    );
  await command(new RegisterUser({ userUlid: ulid(), email, password }));
  return redirect('login.show', {}, { registered: 1 });
}

// Returns the page with the form to log in: GET /login. After a sign-up, the query string has
// registered=1, and the page shows a notice. The view logInPage() makes the page (D-140).
export function logInFormController(request) {
  const { registered } = z.object({ registered: z.literal('1').optional() }).parse(request.query);
  return htmlPage(logInPage({ user: request.user, registered: registered === '1' }));
}

// Starts a session: POST /login (T-02). The controller makes the session token. The message has
// only its hash. The browser gets the token in the session cookie, and then the page of the todos.
// A wrong email address or password gets status 401 (T-03).
export async function startSessionController(request) {
  const { email, password } = z
    .object({ email: z.email().max(254), password: z.string().min(1).max(200) })
    .parse(
      await request
        .formData()
        .then((form) => Object.fromEntries(form))
        .catch(() => null),
    );
  const token = newToken();
  await command(new StartSession({ email, password, tokenHash: await hashToken(token) }));
  return redirect('todos.index', {}, {}, { 'set-cookie': sessionCookie(token) });
}

// Ends the session of the request: POST /logout (T-02). The response deletes the session cookie.
export async function endSessionController(request) {
  await command(new EndSession({ tokenHash: request.tokenHash }));
  return redirect('login.show', {}, {}, { 'set-cookie': expiredSessionCookie() });
}

// Returns the account page: GET /account. The page has the forms for the API token (T-02). The
// view accountPage() makes the page (D-140).
export async function getUserController(request) {
  const account = /** @type {{ ulid: string, email: string }} */ (
    await query(new GetUser({ userUlid: request.user.ulid }))
  );
  return htmlPage(accountPage({ user: request.user, account }));
}

// Creates an API token: POST /account/api-token (T-02). The page shows the token one time. The
// store keeps only its hash. This page is the exception to the redirect after a form (D-136). The
// header Cache-Control stops a cache that keeps the page with the token.
export async function createApiTokenController(request) {
  const token = newToken();
  await command(
    new CreateApiToken({ userUlid: request.user.ulid, tokenHash: await hashToken(token) }),
  );
  const response = htmlPage(apiTokenPage({ user: request.user, token }));
  response.headers.set('cache-control', 'no-store');
  return response;
}

// Revokes the API token of the user: POST /account/api-token/revoke (T-02).
export async function revokeApiTokenController(request) {
  await command(new RevokeApiToken({ userUlid: request.user.ulid }));
  return redirect('account.show');
}
