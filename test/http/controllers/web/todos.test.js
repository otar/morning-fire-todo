import { exports } from 'cloudflare:workers';
import { ulid } from 'durable-events';
import { beforeAll, describe, expect, it } from 'vitest';
import { newSession } from '#test/session.js';

// The Content-Security-Policy header of each page and of each error page.
const policy = "default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";

/** @type {Awaited<ReturnType<typeof newSession>>} */
let session;

// Each request of these tests has the session cookie of `session` (D-86, D-135).
beforeAll(async () => {
  session = await newSession();
});

// Sends a request to the Worker, as a browser does. `form` becomes the body of a form. The test
// reads each redirect, and does not follow it.
function web(path, { method = 'GET', form = undefined, cookie = session.cookie } = {}) {
  return exports.default.fetch(`https://example.com${path}`, {
    method,
    headers: { cookie },
    body: form === undefined ? undefined : new URLSearchParams(form),
    redirect: 'manual',
  });
}

// Makes sure that the response is a redirect to the page of the todos (D-136).
function expectRedirectToTodos(response) {
  expect(response.status).toBe(303);
  expect(response.headers.get('location')).toBe('/todos');
}

// Makes sure that the response is an error page with the status (D-42, D-86).
function expectErrorPage(response, status) {
  expect(response.status).toBe(status);
  expect(response.headers.get('content-type')).toBe('text/html; charset=utf-8');
  expect(response.headers.get('content-security-policy')).toBe(policy);
  expect(response.headers.get('x-content-type-options')).toBe('nosniff');
}

// Adds a todo for a new user, and returns the cookie and the ULID of the todo. The todo is the
// only todo on the page of this user.
async function addTodo(title = 'Buy milk') {
  const { cookie } = await newSession();
  expectRedirectToTodos(await web('/todos', { method: 'POST', form: { title }, cookie }));
  const page = await (await web('/todos', { cookie })).text();
  const [, todoUlid] = /href="\/todos\/(\w+)\/edit"/.exec(page);
  return { cookie, todoUlid };
}

describe('the todo web routes', () => {
  it('sends the browser from / to the page of the todos', async () => {
    expectRedirectToTodos(await web('/'));
  });

  it('returns the page of the todos with the form to add a todo', async () => {
    const { cookie } = await newSession();

    const response = await web('/todos', { cookie });

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('text/html; charset=utf-8');
    expect(response.headers.get('content-security-policy')).toBe(policy);
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    const page = await response.text();
    expect(page).toContain('<h1>Todos</h1>');
    expect(page).toContain('<form class="inline" method="post" action="/todos">');
    expect(page).toContain('You have no todos.');
    expect(page).not.toContain('<script');
  });

  it('adds a todo, and shows its escaped title on the page', async () => {
    const { cookie, todoUlid } = await addTodo(`<img src=x onerror=alert(1)>`);

    const page = await (await web('/todos', { cookie })).text();

    expect(page).toContain('<li class="todo">');
    expect(page).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(page).not.toContain('<img src=x');
    expect(page).toContain(`action="/todos/${todoUlid}/complete"`);
    expect(page).toContain(`action="/todos/${todoUlid}/delete"`);
  });

  it('returns a 400 error page for a title that is not valid', async () => {
    for (const form of [{ title: ' ' }, {}]) {
      expectErrorPage(await web('/todos', { method: 'POST', form }), 400);
    }
  });

  it('gives the links to the pages of the todos', async () => {
    const { cookie } = await newSession();
    for (const title of ['A', 'B']) {
      await web('/todos', { method: 'POST', form: { title }, cookie });
    }

    const first = await (await web('/todos?limit=1', { cookie })).text();
    const [, next] = /href="\/todos\?limit=1&amp;after=(\w+)">Next page/.exec(first);
    const second = await (await web(`/todos?limit=1&after=${next}`, { cookie })).text();

    expect(first).toContain('<span class="title">A</span>');
    expect(first).not.toContain('First page');
    expect(second).toContain('<span class="title">B</span>');
    expect(second).toContain('<a href="/todos?limit=1">First page</a>');
    expect(second).not.toContain('Next page');
  });

  it('returns a 400 error page for a query string that is not valid', async () => {
    expectErrorPage(await web('/todos?limit=0'), 400);
  });

  it('returns the page with the form to change the title', async () => {
    const { cookie, todoUlid } = await addTodo('Buy "milk"');

    const response = await web(`/todos/${todoUlid}/edit`, { cookie });

    expect(response.status).toBe(200);
    expect(response.headers.get('content-security-policy')).toBe(policy);
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    const page = await response.text();
    expect(page).toContain(`action="/todos/${todoUlid}/title"`);
    expect(page).toContain('value="Buy &quot;milk&quot;"');
  });

  it('changes the title of a todo', async () => {
    const { cookie, todoUlid } = await addTodo();

    const response = await web(`/todos/${todoUlid}/title`, {
      method: 'POST',
      form: { title: 'Buy bread' },
      cookie,
    });

    expectRedirectToTodos(response);
    expect(await (await web('/todos', { cookie })).text()).toContain(
      '<span class="title">Buy bread</span>',
    );
  });

  it('returns a 400 error page for a new title that is not valid', async () => {
    const { cookie, todoUlid } = await addTodo();

    const response = await web(`/todos/${todoUlid}/title`, {
      method: 'POST',
      form: { title: '' },
      cookie,
    });

    expectErrorPage(response, 400);
  });

  it('marks a todo as done, and as not done', async () => {
    const { cookie, todoUlid } = await addTodo();

    expectRedirectToTodos(await web(`/todos/${todoUlid}/complete`, { method: 'POST', cookie }));
    const done = await (await web('/todos', { cookie })).text();
    expectRedirectToTodos(await web(`/todos/${todoUlid}/reopen`, { method: 'POST', cookie }));
    const open = await (await web('/todos', { cookie })).text();

    expect(done).toContain('<li class="todo done">');
    expect(done).toContain(`action="/todos/${todoUlid}/reopen"`);
    expect(open).toContain('<li class="todo">');
    expect(open).toContain(`action="/todos/${todoUlid}/complete"`);
  });

  it('deletes a todo', async () => {
    const { cookie, todoUlid } = await addTodo();

    expectRedirectToTodos(await web(`/todos/${todoUlid}/delete`, { method: 'POST', cookie }));

    expect(await (await web('/todos', { cookie })).text()).toContain('You have no todos.');
    expectErrorPage(await web(`/todos/${todoUlid}/edit`, { cookie }), 404);
  });

  // A route with a path ULID and a body gets a valid body in these tests (D-35, D-86).
  it('returns a 404 error page for an unknown todo, and for a path ULID that is not valid', async () => {
    for (const todoUlid of [ulid(), 'not-a-ulid']) {
      expectErrorPage(await web(`/todos/${todoUlid}/edit`), 404);
      expectErrorPage(
        await web(`/todos/${todoUlid}/title`, { method: 'POST', form: { title: 'Buy bread' } }),
        404,
      );
      for (const action of ['complete', 'reopen', 'delete']) {
        expectErrorPage(await web(`/todos/${todoUlid}/${action}`, { method: 'POST' }), 404);
      }
    }
  });

  it('returns a 404 error page for the todo of another user', async () => {
    const { todoUlid } = await addTodo();

    expectErrorPage(await web(`/todos/${todoUlid}/edit`), 404);
    expectErrorPage(await web(`/todos/${todoUlid}/delete`, { method: 'POST' }), 404);
  });
});
