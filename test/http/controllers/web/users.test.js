import { env, exports } from 'cloudflare:workers';
import { ulid } from 'durable-events';
import { describe, expect, it } from 'vitest';
import { hashToken, newToken } from '#/lib/auth.js';
import { readModel, store } from '#/lib/durableObjects.js';
import { newSession } from '#test/session.js';

// The Content-Security-Policy header of each page and of each error page.
const policy = "default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";

// Sends a request to the Worker, as a browser does. `form` becomes the body of a form. The test
// reads each redirect, and does not follow it.
function web(path, { method = 'GET', form = undefined, cookie = undefined } = {}) {
  return exports.default.fetch(`https://example.com${path}`, {
    method,
    headers: cookie === undefined ? {} : { cookie },
    body: form === undefined ? undefined : new URLSearchParams(form),
    redirect: 'manual',
  });
}

// Makes sure that the response is a page or an error page with the status and the two headers of
// htmlPage() (D-86, D-128).
function expectPage(response, status) {
  expect(response.status).toBe(status);
  expect(response.headers.get('content-type')).toBe('text/html; charset=utf-8');
  expect(response.headers.get('content-security-policy')).toBe(policy);
  expect(response.headers.get('x-content-type-options')).toBe('nosniff');
}

// Signs up with a new email address, and returns the email address and the password.
async function signUp() {
  const email = `${ulid().toLowerCase()}@example.com`;
  const password = 'correct horse';
  const response = await web('/signup', { method: 'POST', form: { email, password } });
  expect(response.status).toBe(303);
  return { email, password };
}

// Logs in, and returns the value of the Cookie header for the new session.
async function logIn(email, password) {
  const response = await web('/login', { method: 'POST', form: { email, password } });
  expect(response.status).toBe(303);
  return response.headers.get('set-cookie').split(';')[0];
}

describe('the user web routes', () => {
  it('returns the pages with the forms to sign up and to log in', async () => {
    const signUpPage = await web('/signup');
    const logInPage = await web('/login');

    expectPage(signUpPage, 200);
    expect(await signUpPage.text()).toContain(
      '<form class="stack" method="post" action="/signup">',
    );
    expectPage(logInPage, 200);
    const page = await logInPage.text();
    expect(page).toContain('<form class="stack" method="post" action="/login">');
    expect(page).not.toContain('Your account is ready.');
  });

  it('shows a notice on the page to log in after a sign-up', async () => {
    const response = await web('/login?registered=1');

    expectPage(response, 200);
    expect(await response.text()).toContain('Your account is ready. Log in.');
    expectPage(await web('/login?registered=yes'), 400);
  });

  it('registers a user, and sends the browser to the page to log in', async () => {
    const email = `${ulid().toLowerCase()}@example.com`;

    const response = await web('/signup', {
      method: 'POST',
      form: { email, password: 'correct horse' },
    });

    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe('/login?registered=1');
    const account = await store(env.AUTH_STORE).getAccount(email);
    expect(account.passwordHash).toMatch(/^pbkdf2-sha256\$/);
    expect(await readModel(env.USERS_READ_MODEL).getUser(account.userUlid)).toEqual({
      ulid: account.userUlid,
      email,
    });
  });

  it('returns a 409 error page for an email address that an account has already', async () => {
    const { email } = await signUp();

    const response = await web('/signup', {
      method: 'POST',
      form: { email: email.toUpperCase(), password: 'another horse' },
    });

    expectPage(response, 409);
    expect(await response.text()).toContain('An account with this email address exists already.');
  });

  it('returns a 400 error page for a sign-up that is not valid', async () => {
    for (const form of [
      { email: 'not an email address', password: 'correct horse' },
      { email: 'a@example.com', password: 'short' },
      {},
    ]) {
      expectPage(await web('/signup', { method: 'POST', form }), 400);
    }
  });

  it('logs in with the session cookie, and shows the email address in the layout', async () => {
    const { email, password } = await signUp();

    const response = await web('/login', { method: 'POST', form: { email, password } });

    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe('/todos');
    const setCookie = response.headers.get('set-cookie');
    expect(setCookie).toMatch(
      /^session=[\w-]{43}; Path=\/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000$/,
    );
    const page = await web('/todos', { cookie: setCookie.split(';')[0] });
    expectPage(page, 200);
    expect(await page.text()).toContain(`<a href="/account">${email}</a>`);
  });

  // The page does not show if the email address or the password is wrong (D-138).
  it('returns a 401 error page for a wrong password and for an unknown email address', async () => {
    const { email } = await signUp();

    for (const form of [
      { email, password: 'wrong horse' },
      { email: `${ulid().toLowerCase()}@example.com`, password: 'correct horse' },
    ]) {
      const response = await web('/login', { method: 'POST', form });
      expectPage(response, 401);
      expect(response.headers.get('set-cookie')).toBeNull();
      expect(await response.text()).toContain('The email address or the password is not correct.');
    }
  });

  it('returns a 400 error page for a log-in that is not valid', async () => {
    expectPage(await web('/login', { method: 'POST', form: { email: 'a@example.com' } }), 400);
  });

  it('logs out: deletes the session and the cookie', async () => {
    const { cookie } = await newSession();

    const response = await web('/logout', { method: 'POST', cookie });

    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe('/login');
    expect(response.headers.get('set-cookie')).toContain('session=;');
    expect(response.headers.get('set-cookie')).toContain('Max-Age=0');
    const after = await web('/todos', { cookie });
    expect(after.status).toBe(303);
    expect(after.headers.get('location')).toBe('/login');
  });

  it('returns the account page with the forms for the API token', async () => {
    const { email, cookie } = await newSession();

    const response = await web('/account', { cookie });

    expectPage(response, 200);
    const page = await response.text();
    expect(page).toContain(`<p>Email address: ${email}</p>`);
    expect(page).toContain('action="/account/api-token"');
    expect(page).toContain('action="/account/api-token/revoke"');
  });

  // The API refuses this email address. Thus the test writes the row directly to the read model
  // (D-89).
  it('escapes an email address that contains HTML', async () => {
    const { userUlid, cookie } = await newSession();
    const email = `"><img src=x onerror=alert(1)>&'`;
    await readModel(env.USERS_READ_MODEL).addUser({ ulid: userUlid, email, version: 2 });

    const page = await (await web('/account', { cookie })).text();

    expect(page).not.toContain('<img src=x');
    expect(page).toContain('Email address: &quot;&gt;&lt;img src=x onerror=alert(1)&gt;&amp;&#39;');
  });

  // The account page reads the read model. Thus a user without a row gets a 404 error page.
  it('returns a 404 error page for a user that the read model does not have', async () => {
    const userUlid = ulid();
    const token = newToken();
    await store(env.AUTH_STORE).addAccount({
      userUlid,
      email: `${userUlid}@example.com`,
      passwordHash: 'none',
    });
    await store(env.AUTH_STORE).addSession({
      tokenHash: await hashToken(token),
      userUlid,
      expiresAt: Date.now() + 60000,
    });

    const response = await web('/account', { cookie: `session=${token}` });

    expectPage(response, 404);
    expect(await response.text()).toContain('The user does not exist.');
  });

  it('creates an API token, shows it one time, and a new token replaces the old token', async () => {
    const { email, password } = await signUp();
    const cookie = await logIn(email, password);

    const first = await web('/account/api-token', { method: 'POST', cookie });
    const second = await web('/account/api-token', { method: 'POST', cookie });

    expectPage(first, 200);
    expect(first.headers.get('cache-control')).toBe('no-store');
    const [, firstToken] = /<code class="token">([\w-]+)<\/code>/.exec(await first.text());
    const [, secondToken] = /<code class="token">([\w-]+)<\/code>/.exec(await second.text());
    const api = (token) =>
      exports.default.fetch('https://example.com/api/todos', {
        headers: { authorization: `Bearer ${token}` },
      });
    expect((await api(firstToken)).status).toBe(401);
    expect((await api(secondToken)).status).toBe(200);
  });

  it('revokes the API token', async () => {
    const { cookie, authorization } = await newSession();

    const response = await web('/account/api-token/revoke', { method: 'POST', cookie });

    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe('/account');
    const api = await exports.default.fetch('https://example.com/api/todos', {
      headers: { authorization },
    });
    expect(api.status).toBe(401);
  });
});
