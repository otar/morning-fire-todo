// The web controllers of the users: sign up, log in, log out, and the account page (D-47, D-136,
// D-137). A web controller returns an HTML page in the layout, or a redirect with status 303. The
// tag html`...` escapes each value in the page (D-48, D-128). The authentication guard put the user
// of the session on the request. A controller puts the ULID of this user into the message (D-114).
import { command, query } from '@otar/zeg';
import { ulid } from 'durable-events';
import { z } from 'zod';
import CreateApiToken from '#/commands/CreateApiToken.js';
import EndSession from '#/commands/EndSession.js';
import RegisterUser from '#/commands/RegisterUser.js';
import RevokeApiToken from '#/commands/RevokeApiToken.js';
import StartSession from '#/commands/StartSession.js';
import { expiredSessionCookie, hashToken, newToken, sessionCookie } from '#/lib/auth.js';
import { html, htmlPage, layout, redirect } from '#/lib/html.js';
import GetUser from '#/queries/GetUser.js';

// Sends the browser to the todos: GET / (D-136). The guard sends a browser without a session to
// the page to log in.
export function homeController() {
  return redirect('/todos');
}

// Returns the page with the form to sign up: GET /signup. The attributes of the inputs let the
// browser examine the values before it sends the form. The controller of POST /signup examines
// them again (D-30).
export function signUpFormController(request) {
  return htmlPage(
    'Sign up',
    layout(
      request.user,
      html`<h1>Sign up</h1>
        <form class="stack" method="post" action="/signup">
          <div>
            <label for="email">Email address</label>
            <input
              id="email"
              name="email"
              type="email"
              maxlength="254"
              autocomplete="email"
              required
            />
          </div>
          <div>
            <label for="password">Password (8 characters or more)</label>
            <input
              id="password"
              name="password"
              type="password"
              minlength="8"
              maxlength="200"
              autocomplete="new-password"
              required
            />
          </div>
          <div>
            <button type="submit" class="primary">Sign up</button>
          </div>
        </form>
        <p class="muted">Do you have an account? <a href="/login">Log in</a>.</p>`,
    ),
  );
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
  return redirect('/login?registered=1');
}

// Returns the page with the form to log in: GET /login. After a sign-up, the query string has
// registered=1, and the page shows a notice.
export function logInFormController(request) {
  const { registered } = z.object({ registered: z.literal('1').optional() }).parse(request.query);
  return htmlPage(
    'Log in',
    layout(
      request.user,
      html`<h1>Log in</h1>
        ${registered && html`<p class="notice">Your account is ready. Log in.</p>`}
        <form class="stack" method="post" action="/login">
          <div>
            <label for="email">Email address</label>
            <input
              id="email"
              name="email"
              type="email"
              maxlength="254"
              autocomplete="email"
              required
            />
          </div>
          <div>
            <label for="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              maxlength="200"
              autocomplete="current-password"
              required
            />
          </div>
          <div>
            <button type="submit" class="primary">Log in</button>
          </div>
        </form>
        <p class="muted">Do you have no account? <a href="/signup">Sign up</a>.</p>`,
    ),
  );
}

// Starts a session: POST /login (D-137). The controller makes the session token. The message has
// only its hash. The browser gets the token in the session cookie, and then the page of the todos.
// A wrong email address or password gets status 401 (D-138).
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
  return redirect('/todos', { 'set-cookie': sessionCookie(token) });
}

// Ends the session of the request: POST /logout (D-137). The response deletes the session cookie.
export async function endSessionController(request) {
  await command(new EndSession({ tokenHash: request.tokenHash }));
  return redirect('/login', { 'set-cookie': expiredSessionCookie() });
}

// Returns the account page: GET /account. The page has the forms for the API token (D-137).
export async function getUserController(request) {
  const user = /** @type {{ ulid: string, email: string }} */ (
    await query(new GetUser({ userUlid: request.user.ulid }))
  );
  return htmlPage(
    'Account',
    layout(
      request.user,
      html`<h1>Account</h1>
        <p>Email address: ${user.email}</p>
        <h2>API token</h2>
        <p>
          Each request to the API under <code>/api</code> needs an API token in the header
          <code>Authorization: Bearer &lt;token&gt;</code>. You can have one API token. A new API
          token replaces the old API token.
        </p>
        <div class="inline">
          <form method="post" action="/account/api-token">
            <button type="submit" class="primary">Create API token</button>
          </form>
          <form method="post" action="/account/api-token/revoke">
            <button type="submit" class="danger">Revoke API token</button>
          </form>
        </div>`,
    ),
  );
}

// Creates an API token: POST /account/api-token (D-137). The page shows the token one time. The
// store keeps only its hash. This page is the exception to the redirect after a form (D-136). The
// header Cache-Control stops a cache that keeps the page with the token.
export async function createApiTokenController(request) {
  const token = newToken();
  await command(
    new CreateApiToken({ userUlid: request.user.ulid, tokenHash: await hashToken(token) }),
  );
  const response = htmlPage(
    'API token',
    layout(
      request.user,
      html`<h1>API token</h1>
        <p>
          Copy this API token now. The app keeps only a hash of it. Thus it cannot show it again.
        </p>
        <code class="token">${token}</code>
        <p><a href="/account">Back to the account</a></p>`,
    ),
  );
  response.headers.set('cache-control', 'no-store');
  return response;
}

// Revokes the API token of the user: POST /account/api-token/revoke (D-137).
export async function revokeApiTokenController(request) {
  await command(new RevokeApiToken({ userUlid: request.user.ulid }));
  return redirect('/account');
}
