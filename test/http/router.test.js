import { ZegError } from '@otar/zeg';
import { exports } from 'cloudflare:workers';
import { ConcurrencyError, ConsumerError, DurableEventsError, ulid } from 'durable-events';
import { describe, expect, it, vi } from 'vitest';
import { ZodError } from 'zod';
import { toErrorPage, toProblem } from '#/http/router.js';
import { newSession } from '#test/session.js';

// Makes a ConsumerError with a fake event. The event is a plain object, because testEvent() accepts
// only a class of src/events/. Thus this test file does not use the example (D-86).
/** @param {string} aggregateUlid */
function consumerErrorOf(aggregateUlid) {
  return new ConsumerError({
    consumer: 'FakeProjection',
    event: {
      meta: {
        eventUlid: ulid(),
        type: 'FakeEvent',
        aggregateType: 'FakeAggregateRoot',
        aggregateUlid,
        store: 'global',
        version: 1,
        createdAt: '2026-01-01T00:00:00.000Z',
        custom: {},
      },
    },
    cause: 'x',
  });
}

describe('the router', () => {
  // Router has no default 404. The function in the option finally of the API router gives this
  // problem response (D-40).
  // The guard refuses a request without authentication before the router looks for a route. Thus
  // the tests send authenticated requests (D-86, D-135).
  it('returns a 404 problem response for a path under /api that no route handles', async () => {
    const { authorization } = await newSession();
    for (const url of ['https://example.com/api', 'https://example.com/api/nothing']) {
      const response = await exports.default.fetch(url, { headers: { authorization } });
      expect(response.status).toBe(404);
      expect(response.headers.get('content-type')).toBe('application/problem+json');
    }
  });

  // The web router gets each path outside /api that matches no asset (D-40, D-78).
  it('returns a 404 error page for a path outside /api that no route handles', async () => {
    const { cookie } = await newSession();
    for (const url of ['https://example.com/nothing', 'https://example.com/apix']) {
      const response = await exports.default.fetch(url, { headers: { cookie } });
      expect(response.status).toBe(404);
      expect(response.headers.get('content-type')).toBe('text/html; charset=utf-8');
      expect(await response.text()).toContain('<h1>404 Not Found</h1>');
    }
  });
});

// Each test calls toProblem() with a fake error and makes sure that the result agrees with D-42,
// D-43, D-44, and D-72.
describe('toProblem', () => {
  async function problemOf(error) {
    const response = toProblem(error);
    expect(response.headers.get('content-type')).toBe('application/problem+json');
    const body = await response.json();
    expect(body).toMatchObject({ type: 'about:blank', status: response.status });
    expect(body.title).toEqual(expect.any(String));
    return { status: response.status, body };
  }

  it('returns status 400 VALIDATION with the zod issues', async () => {
    const error = new ZodError([
      { code: 'custom', path: ['email'], message: 'Not valid.', input: 'x' },
    ]);

    const { status, body } = await problemOf(error);

    expect(status).toBe(400);
    expect(body.code).toBe('VALIDATION');
    expect(body.errors).toEqual([{ path: ['email'], code: 'custom', message: 'Not valid.' }]);
  });

  // After a ConsumerError, the event store contains the events. Thus the response is not a problem
  // response (D-44). The log line contains error.toJSON(), which has no payloads (D-72).
  it('returns status 202 with the ULID of the aggregate for a ConsumerError', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const aggregateUlid = ulid();
    const error = consumerErrorOf(aggregateUlid);

    const response = toProblem(error);

    expect(response.status).toBe(202);
    expect(response.headers.get('content-type')).toBe('application/json');
    expect(await response.json()).toEqual({ ulid: aggregateUlid });
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0][0]).toEqual({ message: 'consumer failed', error: error.toJSON() });
    expect(spy.mock.calls[0][0].error).toMatchObject({
      code: 'CONSUMER_FAILED',
      consumer: 'FakeProjection',
      aggregateUlid,
    });
    spy.mockRestore();
  });

  it('returns status 404 NOT_FOUND for an Error with the code NOT_FOUND', async () => {
    const { status, body } = await problemOf(
      Object.assign(new Error('The user does not exist.'), { code: 'NOT_FOUND' }),
    );

    expect(status).toBe(404);
    expect(body.code).toBe('NOT_FOUND');
    expect(body.detail).toBe('The user does not exist.');
  });

  it('returns status 409 DOMAIN_RULE for an Error with the code DOMAIN_RULE', async () => {
    const { status, body } = await problemOf(
      Object.assign(new Error('The user exists already.'), { code: 'DOMAIN_RULE' }),
    );

    expect(status).toBe(409);
    expect(body.code).toBe('DOMAIN_RULE');
    expect(body.detail).toBe('The user exists already.');
  });

  // RFC 9110 requires the header WWW-Authenticate in a 401 response (T-03).
  it.each(['UNAUTHENTICATED', 'INVALID_CREDENTIALS'])(
    'returns status 401 %s with the header WWW-Authenticate',
    async (errorCode) => {
      const response = toProblem(Object.assign(new Error('Log in first.'), { code: errorCode }));

      expect(response.status).toBe(401);
      expect(response.headers.get('www-authenticate')).toBe('Bearer');
      expect(await response.json()).toMatchObject({
        title: 'Unauthorized',
        code: errorCode,
        detail: 'Log in first.',
      });
    },
  );

  it('returns status 409 CONCURRENCY for a ConcurrencyError', async () => {
    const error = new ConcurrencyError({
      aggregateType: 'UserAggregateRoot',
      aggregateUlid: '01ARZ3NDEKTSV4RRFFQ69G5FAV',
      expectedVersion: 0,
      actualVersion: 1,
    });

    const { status, body } = await problemOf(error);

    expect(status).toBe(409);
    expect(body.code).toBe('CONCURRENCY');
  });

  it.each(
    /** @type {const} */ ([
      ['INVALID_ULID', 404, 'NOT_FOUND'],
      ['AGGREGATE_TYPE_MISMATCH', 404, 'NOT_FOUND'],
      ['PAYLOAD_TOO_LARGE', 413, 'PAYLOAD_TOO_LARGE'],
    ]),
  )('returns the status for the error code %s', async (errorCode, expectedStatus, expectedCode) => {
    const { status, body } = await problemOf(new DurableEventsError(errorCode, 'A fake error.'));

    expect(status).toBe(expectedStatus);
    expect(body.code).toBe(expectedCode);
  });

  it('returns status 500 INTERNAL, writes a log line, and hides the text of the error', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const error = new Error('Secret text of the error.', { cause: new Error('The cause.') });

    const { status, body } = await problemOf(error);

    expect(status).toBe(500);
    expect(body.code).toBe('INTERNAL');
    expect(body.detail).not.toContain('Secret');
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0][0]).toMatchObject({
      message: 'request failed',
      error: {
        name: 'Error',
        message: 'Secret text of the error.',
        cause: { message: 'The cause.' },
      },
    });
    // The log line contains the stack of the error and of its cause (D-72).
    const logged = spy.mock.calls[0][0].error;
    expect(logged.stack).toContain('Secret text of the error.');
    expect(logged.cause.stack).toContain('The cause.');
    spy.mockRestore();
  });

  it('returns status 500 INTERNAL for a ZegError', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const { status, body } = await problemOf(new ZegError('HANDLER_NOT_FOUND', 'A fake error.'));

    expect(status).toBe(500);
    expect(body.code).toBe('INTERNAL');
    spy.mockRestore();
  });
});

// The web router uses the same status for each error as the API router (D-42, D-43).
describe('toErrorPage', () => {
  // The Content-Security-Policy header of each page and of each error page (D-128).
  const policy = "default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";

  it('returns an error page with the status and the detail of the error', async () => {
    const response = toErrorPage(
      Object.assign(new Error('The user <b> does not exist.'), { code: 'NOT_FOUND' }),
    );

    expect(response.status).toBe(404);
    expect(response.headers.get('content-type')).toBe('text/html; charset=utf-8');
    expect(response.headers.get('content-security-policy')).toBe(policy);
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    const page = await response.text();
    expect(page).toContain('<h1>404 Not Found</h1>');
    expect(page).toContain('The user &lt;b&gt; does not exist.');
  });

  // The error page of status 400 gives each field that is not valid (D-136).
  it('returns status 400 with the zod issues for a ZodError', async () => {
    const error = new ZodError([
      { code: 'custom', path: ['email'], message: 'Not <valid>.', input: '' },
    ]);

    const response = toErrorPage(error);

    expect(response.status).toBe(400);
    const page = await response.text();
    expect(page).toContain('<h1>400 Bad Request</h1>');
    expect(page).toContain('<li>email: Not &lt;valid&gt;.</li>');
  });

  // A body that is not a form becomes null. Then the path of the zod issue is empty (D-136).
  it('gives only the message for a zod issue with an empty path', async () => {
    const error = new ZodError([{ code: 'custom', path: [], message: 'Not a form.', input: null }]);

    const response = toErrorPage(error);

    expect(await response.text()).toContain('<li>Not a form.</li>');
  });

  it('returns status 409 for an Error with the code DOMAIN_RULE', async () => {
    const response = toErrorPage(
      Object.assign(new Error('The user exists already.'), { code: 'DOMAIN_RULE' }),
    );

    expect(response.status).toBe(409);
    const page = await response.text();
    expect(page).toContain('<h1>409 Conflict</h1>');
    expect(page).toContain('The user exists already.');
  });

  // A web request without a valid session goes to the page to log in (T-03).
  it('returns a redirect to the page to log in for an Error with the code UNAUTHENTICATED', () => {
    const response = toErrorPage(
      Object.assign(new Error('Log in first.'), { code: 'UNAUTHENTICATED' }),
    );

    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe('/login');
  });

  it('returns status 401 for an Error with the code INVALID_CREDENTIALS', async () => {
    const response = toErrorPage(
      Object.assign(new Error('The password is not correct.'), { code: 'INVALID_CREDENTIALS' }),
    );

    expect(response.status).toBe(401);
    expect(response.headers.get('content-security-policy')).toBe(policy);
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    const page = await response.text();
    expect(page).toContain('<h1>401 Unauthorized</h1>');
    expect(page).toContain('The password is not correct.');
  });

  // The error page has the layout of the user of the request (T-04).
  it('gives the error page the layout of the user of the request', async () => {
    const request = Object.assign(new Request('https://example.com/todos'), {
      user: { ulid: ulid(), email: 'a@example.com' },
    });

    const response = toErrorPage(
      Object.assign(new Error('The todo does not exist.'), { code: 'NOT_FOUND' }),
      request,
    );

    expect(await response.text()).toContain('<a href="/account">a@example.com</a>');
  });

  // After a ConsumerError, the web router returns an HTML page with status 202 (D-44).
  it('returns a page with status 202 for a ConsumerError', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const error = consumerErrorOf(ulid());

    const response = toErrorPage(error);

    expect(response.status).toBe(202);
    expect(response.headers.get('content-type')).toBe('text/html; charset=utf-8');
    expect(response.headers.get('content-security-policy')).toBe(policy);
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    const page = await response.text();
    expect(page).toContain('<h1>202 Accepted</h1>');
    expect(page).toContain('The change is stored. A later step failed.');
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0][0]).toEqual({ message: 'consumer failed', error: error.toJSON() });
    spy.mockRestore();
  });

  it('returns status 500, writes a log line, and hides the text of the error', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const response = toErrorPage(new Error('Secret text of the error.'));

    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain('Secret');
    expect(spy).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });
});
