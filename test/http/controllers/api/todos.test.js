import { exports } from 'cloudflare:workers';
import { ulid } from 'durable-events';
import { beforeAll, describe, expect, it } from 'vitest';
import { newSession } from '#test/session.js';

/** @type {Awaited<ReturnType<typeof newSession>>} */
let session;

// Each request of these tests has the API token of `session` (D-86, D-135).
beforeAll(async () => {
  session = await newSession();
});

// Sends an authenticated request to the API. `body` becomes JSON.
function api(method, path, body = undefined, authorization = session.authorization) {
  return exports.default.fetch(`https://example.com/api${path}`, {
    method,
    headers: { authorization, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

// Adds a todo, and returns its ULID.
async function addTodo(title = 'Buy milk', authorization = session.authorization) {
  const response = await api('POST', '/todos', { title }, authorization);
  expect(response.status).toBe(201);
  return (await response.json()).ulid;
}

// The paths of a path ULID for an unknown todo and for a value that is not a ULID (D-35, D-86).
const unknownPaths = () => [ulid(), 'not-a-ulid'];

describe('the todo API routes', () => {
  it('adds a todo, and returns it', async () => {
    const created = await api('POST', '/todos', { title: '  Buy milk  ' });

    expect(created.status).toBe(201);
    const { ulid: todoUlid } = await created.json();
    const read = await api('GET', `/todos/${todoUlid}`);
    expect(read.status).toBe(200);
    expect(await read.json()).toEqual({ ulid: todoUlid, title: 'Buy milk', done: false });
  });

  it('returns status 400 for a body that is not valid', async () => {
    for (const body of [{ title: '' }, { title: 'x'.repeat(201) }, {}]) {
      const response = await api('POST', '/todos', body);
      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({ code: 'VALIDATION' });
    }
    const notJson = await exports.default.fetch('https://example.com/api/todos', {
      method: 'POST',
      headers: { authorization: session.authorization },
      body: 'not json',
    });
    expect(notJson.status).toBe(400);
  });

  it('lists the todos of the user in pages, in ULID order', async () => {
    const own = await newSession();
    const ulids = [];
    for (const title of ['A', 'B', 'C']) {
      ulids.push(await addTodo(title, own.authorization));
    }
    await addTodo('Other');

    const first = await api('GET', '/todos?limit=2', undefined, own.authorization);
    const page = await first.json();
    const second = await api(
      'GET',
      `/todos?limit=2&after=${page.next}`,
      undefined,
      own.authorization,
    );

    expect(first.status).toBe(200);
    expect(page).toEqual({
      todos: [
        { ulid: ulids[0], title: 'A', done: false },
        { ulid: ulids[1], title: 'B', done: false },
      ],
      next: ulids[1],
    });
    expect(await second.json()).toEqual({
      todos: [{ ulid: ulids[2], title: 'C', done: false }],
      next: null,
    });
  });

  it('returns status 400 for a query string that is not valid', async () => {
    for (const query of ['limit=0', 'limit=101', 'limit=x', `after=${ulid().toLowerCase()}`]) {
      const response = await api('GET', `/todos?${query}`);
      expect(response.status).toBe(400);
    }
  });

  it('returns status 404 for an unknown todo, and for a path ULID that is not valid', async () => {
    for (const todoUlid of unknownPaths()) {
      const response = await api('GET', `/todos/${todoUlid}`);
      expect(response.status).toBe(404);
      expect(await response.json()).toMatchObject({ code: 'NOT_FOUND' });
    }
  });

  it('changes the title of a todo', async () => {
    const todoUlid = await addTodo();

    const response = await api('PUT', `/todos/${todoUlid}/title`, { title: 'Buy bread' });

    expect(response.status).toBe(204);
    expect(await (await api('GET', `/todos/${todoUlid}`)).json()).toMatchObject({
      title: 'Buy bread',
    });
  });

  it('returns status 400 for a title that is not valid', async () => {
    const todoUlid = await addTodo();

    const response = await api('PUT', `/todos/${todoUlid}/title`, { title: ' ' });

    expect(response.status).toBe(400);
  });

  it('marks a todo as done, and as not done', async () => {
    const todoUlid = await addTodo();

    const completed = await api('POST', `/todos/${todoUlid}/complete`);
    const done = await (await api('GET', `/todos/${todoUlid}`)).json();
    const reopened = await api('POST', `/todos/${todoUlid}/reopen`);
    const open = await (await api('GET', `/todos/${todoUlid}`)).json();

    expect(completed.status).toBe(204);
    expect(done.done).toBe(true);
    expect(reopened.status).toBe(204);
    expect(open.done).toBe(false);
  });

  it('deletes a todo', async () => {
    const todoUlid = await addTodo();

    const deleted = await api('DELETE', `/todos/${todoUlid}`);

    expect(deleted.status).toBe(204);
    expect((await api('GET', `/todos/${todoUlid}`)).status).toBe(404);
    expect((await api('DELETE', `/todos/${todoUlid}`)).status).toBe(404);
  });

  // A route with a path ULID and a body gets a valid body in these tests. A body that is not valid
  // gets status 400 before the handler loads the aggregate (D-35, D-86).
  it('returns status 404 for each change of an unknown todo or a path ULID that is not valid', async () => {
    for (const todoUlid of unknownPaths()) {
      for (const [method, path, body] of [
        ['PUT', `/todos/${todoUlid}/title`, { title: 'Buy bread' }],
        ['POST', `/todos/${todoUlid}/complete`],
        ['POST', `/todos/${todoUlid}/reopen`],
        ['DELETE', `/todos/${todoUlid}`],
      ]) {
        const response = await api(method, path, body);
        expect(response.status).toBe(404);
        expect(await response.json()).toMatchObject({ code: 'NOT_FOUND' });
      }
    }
  });

  // A user cannot read or change the todo of another user. For this user, the todo does not exist.
  it('returns status 404 for the todo of another user', async () => {
    const todoUlid = await addTodo();
    const { authorization } = await newSession();

    for (const [method, path, body] of [
      ['GET', `/todos/${todoUlid}`],
      ['PUT', `/todos/${todoUlid}/title`, { title: 'Buy bread' }],
      ['POST', `/todos/${todoUlid}/complete`],
      ['POST', `/todos/${todoUlid}/reopen`],
      ['DELETE', `/todos/${todoUlid}`],
    ]) {
      const response = await api(method, path, body, authorization);
      expect(response.status).toBe(404);
    }
    expect(await (await api('GET', `/todos/${todoUlid}`)).json()).toMatchObject({
      title: 'Buy milk',
      done: false,
    });
  });
});
