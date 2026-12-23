import { env, exports } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { readModel } from '#/lib/durableObjects.js';
import { newSession } from '#test/session.js';

// Sends a request to the Worker. The test reads each redirect, and does not follow it.
function send(path, init = {}) {
  return exports.default.fetch(`https://example.com${path}`, { redirect: 'manual', ...init });
}

describe('the authentication guard', () => {
  it('lets a request without authentication get a public route', async () => {
    for (const path of ['/login', '/signup']) {
      const response = await send(path);
      expect(response.status).toBe(200);
      expect(await response.text()).toContain('<a href="/login">Log in</a>');
    }
  });

  it('shows the user of the session on a public route', async () => {
    const session = await newSession();

    const response = await send('/login', { headers: { cookie: session.cookie } });

    expect(response.status).toBe(200);
    expect(await response.text()).toContain(`<a href="/account">${session.email}</a>`);
  });

  // A web request without a valid session goes to the page to log in (T-03).
  it('sends a web request without a valid session to the page to log in', async () => {
    const session = await newSession();
    for (const headers of [
      {},
      { cookie: 'session=unknown' },
      // The web routes do not read the header Authorization (T-02).
      { authorization: session.authorization },
    ]) {
      const response = await send('/todos', { headers });
      expect(response.status).toBe(303);
      expect(response.headers.get('location')).toBe('/login');
    }
  });

  // An API request without a valid API token gets status 401 and the header WWW-Authenticate
  // (T-03).
  it('refuses an API request without a valid API token', async () => {
    const session = await newSession();
    for (const headers of [
      {},
      { authorization: 'Bearer unknown' },
      { authorization: 'Basic abc' },
      // The API does not read the session cookie (T-02).
      { cookie: session.cookie },
    ]) {
      const response = await send('/api/todos', { headers });
      expect(response.status).toBe(401);
      expect(response.headers.get('content-type')).toBe('application/problem+json');
      expect(response.headers.get('www-authenticate')).toBe('Bearer');
      expect(await response.json()).toMatchObject({ code: 'UNAUTHENTICATED' });
    }
  });

  it('lets an authenticated request get a web route and an API route', async () => {
    const session = await newSession();

    const page = await send('/todos', { headers: { cookie: session.cookie } });
    const api = await send('/api/todos', { headers: { authorization: session.authorization } });

    expect(page.status).toBe(200);
    expect(await page.text()).toContain(`<a href="/account">${session.email}</a>`);
    expect(api.status).toBe(200);
    expect(await api.json()).toEqual({ todos: [], next: null });
  });

  // The guard refuses a request that can change data if it comes from another origin (D-136).
  it('refuses a POST request from another origin, and accepts one from the same origin', async () => {
    const session = await newSession();
    const post = (origin) =>
      send('/todos', {
        method: 'POST',
        headers: { cookie: session.cookie, origin },
        body: new URLSearchParams({ title: origin }),
      });

    const other = await post('https://other.example');
    const same = await post('https://example.com');

    expect(other.status).toBe(303);
    expect(other.headers.get('location')).toBe('/login');
    expect(same.status).toBe(303);
    expect(same.headers.get('location')).toBe('/todos');
    const { todos } = await readModel(env.TODOS_READ_MODEL).listTodos({
      ownerUlid: session.userUlid,
      limit: 20,
    });
    expect(todos.map((todo) => todo.title)).toEqual(['https://example.com']);
  });

  // The rule also applies to the public routes, for example the form to log in (D-136). Without the
  // rule, this body gets status 400.
  it('refuses a POST request from another origin to a public route', async () => {
    const response = await send('/login', {
      method: 'POST',
      headers: { origin: 'https://other.example' },
      body: new URLSearchParams({}),
    });

    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe('/login');
  });

  // The rule also applies to the API. A request without the header Origin passes, for example from
  // curl. A request with the method GET also passes (D-136).
  it('refuses an API request from another origin that can change data', async () => {
    const { authorization } = await newSession();
    const post = (headers) =>
      send('/api/todos', {
        method: 'POST',
        headers: { authorization, ...headers },
        body: JSON.stringify({ title: 'Buy milk' }),
      });

    const other = await post({ origin: 'https://other.example' });
    const same = await post({ origin: 'https://example.com' });
    const without = await post({});
    const read = await send('/api/todos', {
      headers: { authorization, origin: 'https://other.example' },
    });

    expect(other.status).toBe(401);
    expect(await other.json()).toMatchObject({
      code: 'UNAUTHENTICATED',
      detail: 'The request comes from another origin.',
    });
    expect(same.status).toBe(201);
    expect(without.status).toBe(201);
    expect(read.status).toBe(200);
    expect((await read.json()).todos).toHaveLength(2);
  });
});
