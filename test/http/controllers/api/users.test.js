import { exports } from 'cloudflare:workers';
import { ulid } from 'durable-events';
import { describe, expect, it } from 'vitest';

// Sends a request to the Worker, as an end user does (D-86).
function api(method, path, body) {
  return exports.default.fetch(`https://example.com/api${path}`, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

// Registers a user and returns the ULID that the controller made (D-34).
async function register(email) {
  const response = await api('POST', '/users', { email });
  return (await response.json()).ulid;
}

describe('the user API routes', () => {
  it('registers a user and reads it', async () => {
    const created = await api('POST', '/users', { email: 'a@example.com' });
    expect(created.status).toBe(201);
    const { ulid: userUlid } = await created.json();

    const read = await api('GET', `/users/${userUlid}`);

    expect(read.status).toBe(200);
    expect(await read.json()).toEqual({ ulid: userUlid, email: 'a@example.com' });
  });

  it('makes a new ULID for each request, and ignores a ULID in the body', async () => {
    const bodyUlid = ulid();

    const first = await api('POST', '/users', { ulid: bodyUlid, email: 'a@example.com' });
    const second = await api('POST', '/users', { ulid: bodyUlid, email: 'a@example.com' });
    const firstUlid = (await first.json()).ulid;
    const secondUlid = (await second.json()).ulid;

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(firstUlid).not.toBe(bodyUlid);
    expect(secondUlid).not.toBe(firstUlid);
  });

  it('changes the email address of a user', async () => {
    const userUlid = await register('a@example.com');

    const changed = await api('PUT', `/users/${userUlid}/email`, { email: 'b@example.com' });
    const read = await api('GET', `/users/${userUlid}`);

    expect(changed.status).toBe(204);
    expect(await read.json()).toEqual({ ulid: userUlid, email: 'b@example.com' });
  });

  it('lists the users in pages', async () => {
    await api('POST', '/users', { email: 'list-1@example.com' });
    await api('POST', '/users', { email: 'list-2@example.com' });

    const first = await (await api('GET', '/users?limit=1')).json();
    const second = await (await api('GET', `/users?limit=1&after=${first.next}`)).json();

    expect(first.users).toHaveLength(1);
    expect(second.users).toHaveLength(1);
    expect(second.users[0].ulid > first.users[0].ulid).toBe(true);
  });

  it('returns status 400 with the zod issues for a body that is not valid', async () => {
    const response = await api('POST', '/users', { email: 'not an email' });

    expect(response.status).toBe(400);
    expect(response.headers.get('content-type')).toBe('application/problem+json');
    const problem = await response.json();
    expect(problem.code).toBe('VALIDATION');
    expect(problem.errors[0].path).toEqual(['email']);
  });

  // The controller changes a body that is not JSON into null. Then zod refuses the null (D-37).
  it('returns status 400 for a body that is not JSON', async () => {
    const response = await exports.default.fetch('https://example.com/api/users', {
      method: 'POST',
      body: 'not JSON',
    });

    expect(response.status).toBe(400);
    const problem = await response.json();
    expect(problem.code).toBe('VALIDATION');
    expect(problem.errors).toHaveLength(1);
    expect(problem.errors[0]).toMatchObject({ path: [], code: 'invalid_type' });
  });

  // The controller of each route with a body has its own .catch(() => null) (D-37). This test sends
  // a body that is not JSON to PUT /api/users/:ulid/email.
  it('returns status 400 for a PUT body that is not JSON', async () => {
    const response = await exports.default.fetch(`https://example.com/api/users/${ulid()}/email`, {
      method: 'PUT',
      body: 'not JSON',
    });

    expect(response.status).toBe(400);
    expect((await response.json()).code).toBe('VALIDATION');
  });

  // z.ulid() also accepts small letters. The read model compares the bytes of the ULIDs. Thus the
  // schema of the controller accepts only capital letters (D-35).
  it('returns status 400 for a ULID with small letters in the query string', async () => {
    const capital = await api('GET', '/users?after=01ARZ3NDEKTSV4RRFFQ69G5FAV');
    const small = await api('GET', '/users?after=01arz3ndektsv4rrffq69g5fav');

    expect(capital.status).toBe(200);
    expect(small.status).toBe(400);
    const problem = await small.json();
    expect(problem.code).toBe('VALIDATION');
    expect(problem.errors[0].path).toEqual(['after']);
  });

  it('returns status 400 for a PUT body and a GET query string that are not valid', async () => {
    const put = await api('PUT', `/users/${ulid()}/email`, { email: 'not an email' });
    const list = await api('GET', '/users?limit=0');

    expect(put.status).toBe(400);
    expect(list.status).toBe(400);
  });

  // The controller validates the body before the handler loads the user. Thus a body that is not
  // valid gets status 400, also with a path value that is not a ULID (D-35).
  it('returns status 400 for a PUT body that is not valid and a path value that is not a ULID', async () => {
    const response = await api('PUT', '/users/not-a-ulid/email', { email: 'not an email' });

    expect(response.status).toBe(400);
    expect((await response.json()).code).toBe('VALIDATION');
  });

  it('returns status 404 for a path ULID that is not valid, and for an unknown user', async () => {
    expect((await api('GET', '/users/not-a-ulid')).status).toBe(404);
    expect((await api('GET', `/users/${ulid()}`)).status).toBe(404);
    expect((await api('PUT', `/users/${ulid()}/email`, { email: 'a@example.com' })).status).toBe(
      404,
    );
    expect((await api('PUT', '/users/not-a-ulid/email', { email: 'a@example.com' })).status).toBe(
      404,
    );
  });
});
